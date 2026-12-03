// SPDX-License-Identifier: MIT
pragma solidity 0.8.34;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {SignatureChecker} from "@openzeppelin/contracts/utils/cryptography/SignatureChecker.sol";

interface IAgentId {
    function balanceOf(address owner) external view returns (uint256);
}

/// @notice Address-bound scan reports and precheck policies for Agent ID holders.
contract AgentGuardianRegistry is Ownable2Step, EIP712 {
    string public constant VERSION = "V1.0.0";
    address public constant BSC_AGENT_ID = 0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F;
    uint256 public constant MAX_ALLOWED_TARGETS = 24;
    bytes32 public constant PASSPORT_ATTESTATION_TYPEHASH = keccak256(
        "PassportAttestation(address agent,address issuer,bytes32 reportHash,uint32 ruleVersion,uint64 scanBlock,uint64 validUntil,uint256 nonce,uint64 deadline,uint64 issuerEpoch)"
    );
    bytes32 public constant POLICY_TYPEHASH = keccak256(
        "Policy(uint256 chainId,address registry,address agent,uint32 version,uint128 dailyLimitWei,uint128 perTransactionLimitWei,uint64 effectiveAt,bool requiresHumanConfirmation,bool blockUnknownContracts,bool blockUnlimitedApprovals,bytes32 allowedTargetsHash)"
    );

    enum ReportType { SelfReported, Attested }

    struct PassportReport {
        bytes32 reportHash;
        uint32 ruleVersion;
        uint64 scanBlock;
        uint64 validUntil;
    }

    struct Attestation {
        address issuer;
        uint256 nonce;
        uint64 deadline;
        uint64 issuerEpoch;
        bytes signature;
    }

    struct Passport {
        address agent;
        PassportReport report;
        uint64 createdAt;
        uint64 updatedAt;
        address issuer;
        uint64 issuerEpoch;
        bool revoked;
        ReportType reportType;
    }

    struct Issuer {
        bool enabled;
        uint64 epoch;
    }

    struct PolicyInput {
        uint128 dailyLimitWei;
        uint128 perTransactionLimitWei;
        uint64 effectiveAt;
        bool requiresHumanConfirmation;
        bool blockUnknownContracts;
        bool blockUnlimitedApprovals;
        address[] allowedTargets;
    }

    struct Policy {
        address agent;
        uint32 version;
        uint64 updatedAt;
        bool disabled;
        bytes32 policyHash;
        PolicyInput settings;
    }

    error InvalidIdentityContract();
    error AgentIdUnavailable();
    error AgentIdRequired();
    error AlreadyRegistered();
    error RecordMissing();
    error AlreadyInactive();
    error InvalidPassportReport();
    error InvalidAttestation();
    error UnauthorizedIssuer();
    error InvalidNonce();
    error AttestationExpired();
    error InvalidPolicy();
    error OwnershipRenunciationDisabled();

    event IssuerUpdated(address indexed issuer, bool enabled, uint64 epoch);
    event PassportRegistered(address indexed agent, bytes32 indexed reportHash, address indexed issuer, ReportType reportType);
    event PassportUpdated(address indexed agent, bytes32 indexed reportHash, address indexed issuer, ReportType reportType);
    event PassportRevoked(address indexed agent, bytes32 indexed reportHash);
    event PolicyRegistered(address indexed agent, bytes32 indexed policyHash, uint32 version);
    event PolicyUpdated(address indexed agent, bytes32 indexed policyHash, uint32 version);
    event PolicyDisabled(address indexed agent, bytes32 indexed policyHash, uint32 version);

    IAgentId public immutable agentId;
    mapping(address => Issuer) public issuers;
    mapping(address => uint256) public attestationNonces;
    mapping(address => Passport) private _passports;
    mapping(address => Policy) private _policies;

    constructor(address identityContract, address initialOwner)
        Ownable(initialOwner)
        EIP712("Agent Guardian Registry", "1")
    {
        if (identityContract.code.length == 0 || (block.chainid == 56 && identityContract != BSC_AGENT_ID)) {
            revert InvalidIdentityContract();
        }
        agentId = IAgentId(identityContract);
    }

    function hasAgentId(address agent) public view returns (bool) {
        if (agent == address(0)) return false;
        // Validate the raw ABI result so unavailable or incompatible registries fail closed.
        address source = address(agentId);
        (bool ok, bytes memory data) = source.staticcall(abi.encodeCall(IAgentId.balanceOf, (agent)));
        if (!ok || data.length != 32) revert AgentIdUnavailable();
        return abi.decode(data, (uint256)) != 0;
    }

    function setIssuer(address issuer, bool enabled) external onlyOwner {
        Issuer storage current = issuers[issuer];
        if (issuer == address(0) || current.enabled == enabled) revert InvalidAttestation();
        current.enabled = enabled;
        current.epoch += 1;
        emit IssuerUpdated(issuer, enabled, current.epoch);
    }

    function renounceOwnership() public pure override {
        revert OwnershipRenunciationDisabled();
    }

    function registerPassport(PassportReport calldata report, Attestation calldata proof) external {
        if (_passports[msg.sender].createdAt != 0) revert AlreadyRegistered();
        (address issuer, ReportType reportType) = _writePassport(report, proof);
        emit PassportRegistered(msg.sender, report.reportHash, issuer, reportType);
    }

    function updatePassport(PassportReport calldata report, Attestation calldata proof) external {
        if (_passports[msg.sender].createdAt == 0) revert RecordMissing();
        (address issuer, ReportType reportType) = _writePassport(report, proof);
        emit PassportUpdated(msg.sender, report.reportHash, issuer, reportType);
    }

    function revokePassport() external {
        Passport storage passport = _passports[msg.sender];
        if (passport.createdAt == 0) revert RecordMissing();
        if (passport.revoked) revert AlreadyInactive();
        passport.revoked = true;
        passport.updatedAt = uint64(block.timestamp);
        attestationNonces[msg.sender] += 1;
        emit PassportRevoked(msg.sender, passport.report.reportHash);
    }

    function getPassport(address agent) external view returns (Passport memory) {
        return _passports[agent];
    }

    /// @notice Checks presence, expiry, issuer status and current Agent ID membership.
    /// @dev Self-reported records can be current without being independently verified.
    function isPassportValid(address agent) external view returns (bool) {
        Passport storage passport = _passports[agent];
        if (passport.createdAt == 0 || passport.revoked || passport.report.validUntil <= block.timestamp) return false;
        if (passport.reportType == ReportType.Attested) {
            Issuer storage issuer = issuers[passport.issuer];
            if (!issuer.enabled || issuer.epoch != passport.issuerEpoch) return false;
        }
        return hasAgentId(agent);
    }

    function registerPolicy(PolicyInput calldata settings) external {
        if (_policies[msg.sender].version != 0) revert AlreadyRegistered();
        bytes32 policyHash = _writePolicy(settings, 1);
        emit PolicyRegistered(msg.sender, policyHash, 1);
    }

    function updatePolicy(PolicyInput calldata settings) external {
        uint32 version = _policies[msg.sender].version;
        if (version == 0) revert RecordMissing();
        version += 1;
        bytes32 policyHash = _writePolicy(settings, version);
        emit PolicyUpdated(msg.sender, policyHash, version);
    }

    function disablePolicy() external {
        Policy storage policy = _policies[msg.sender];
        if (policy.version == 0) revert RecordMissing();
        if (policy.disabled) revert AlreadyInactive();
        policy.disabled = true;
        policy.updatedAt = uint64(block.timestamp);
        emit PolicyDisabled(msg.sender, policy.policyHash, policy.version);
    }

    function getPolicy(address agent) external view returns (Policy memory) {
        return _policies[agent];
    }

    function isPolicyActive(address agent) external view returns (bool) {
        Policy storage policy = _policies[agent];
        return policy.version != 0 && !policy.disabled && block.timestamp >= policy.settings.effectiveAt && hasAgentId(agent);
    }

    function _writePassport(PassportReport calldata report, Attestation calldata proof)
        private returns (address issuer, ReportType reportType)
    {
        _requireAgentId();
        if (report.reportHash == bytes32(0) || report.ruleVersion == 0 || report.scanBlock == 0
            || report.scanBlock > block.number || report.validUntil <= block.timestamp) revert InvalidPassportReport();

        uint256 nonce = attestationNonces[msg.sender];
        uint64 issuerEpoch;
        if (proof.issuer == address(0)) {
            if (proof.signature.length != 0 || proof.nonce != 0 || proof.deadline != 0 || proof.issuerEpoch != 0) {
                revert InvalidAttestation();
            }
            issuer = msg.sender;
            reportType = ReportType.SelfReported;
        } else {
            Issuer storage authorized = issuers[proof.issuer];
            if (proof.issuer == msg.sender || !authorized.enabled || authorized.epoch != proof.issuerEpoch) {
                revert UnauthorizedIssuer();
            }
            if (proof.nonce != nonce) revert InvalidNonce();
            if (proof.deadline <= block.timestamp) revert AttestationExpired();
            bytes32 structHash = keccak256(abi.encode(
                PASSPORT_ATTESTATION_TYPEHASH, msg.sender, proof.issuer, report.reportHash, report.ruleVersion,
                report.scanBlock, report.validUntil, proof.nonce, proof.deadline, proof.issuerEpoch
            ));
            if (!SignatureChecker.isValidSignatureNow(proof.issuer, _hashTypedDataV4(structHash), proof.signature)) {
                revert InvalidAttestation();
            }
            issuer = proof.issuer;
            issuerEpoch = proof.issuerEpoch;
            reportType = ReportType.Attested;
        }

        Passport storage passport = _passports[msg.sender];
        if (passport.createdAt == 0) passport.createdAt = uint64(block.timestamp);
        passport.agent = msg.sender;
        passport.report = report;
        passport.updatedAt = uint64(block.timestamp);
        passport.issuer = issuer;
        passport.issuerEpoch = issuerEpoch;
        passport.revoked = false;
        passport.reportType = reportType;
        attestationNonces[msg.sender] = nonce + 1;
    }

    function _writePolicy(PolicyInput calldata settings, uint32 version) private returns (bytes32 policyHash) {
        _requireAgentId();
        if (settings.perTransactionLimitWei > settings.dailyLimitWei || settings.allowedTargets.length > MAX_ALLOWED_TARGETS) {
            revert InvalidPolicy();
        }
        address previous;
        for (uint256 i; i < settings.allowedTargets.length; ++i) {
            address target = settings.allowedTargets[i];
            if (target <= previous) revert InvalidPolicy();
            previous = target;
        }
        policyHash = keccak256(abi.encode(
            POLICY_TYPEHASH, block.chainid, address(this), msg.sender, version,
            settings.dailyLimitWei, settings.perTransactionLimitWei, settings.effectiveAt,
            settings.requiresHumanConfirmation, settings.blockUnknownContracts, settings.blockUnlimitedApprovals,
            keccak256(abi.encode(settings.allowedTargets))
        ));
        Policy storage policy = _policies[msg.sender];
        policy.agent = msg.sender;
        policy.version = version;
        policy.updatedAt = uint64(block.timestamp);
        policy.disabled = false;
        policy.policyHash = policyHash;
        policy.settings = settings;
    }

    function _requireAgentId() private view {
        if (!hasAgentId(msg.sender)) revert AgentIdRequired();
    }
}

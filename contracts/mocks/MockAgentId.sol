// SPDX-License-Identifier: MIT
pragma solidity 0.8.34;

contract MockAgentId {
    mapping(address => uint256) private _balances;
    bool public unavailable;

    function setHolder(address account, bool holder) external {
        _balances[account] = holder ? 1 : 0;
    }

    function setUnavailable(bool value) external {
        unavailable = value;
    }

    function balanceOf(address account) external view returns (uint256) {
        require(!unavailable, "MOCK_UNAVAILABLE");
        return _balances[account];
    }
}

// SPDX-License-Identifier: MIT
pragma solidity 0.8.34;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract MockScanToken is ERC20 {
    constructor(address account) ERC20("Local Scan Token", "MOCK") {
        _mint(account, 100 ether);
    }
}

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/**
 * @title MockUSDC
 * @dev Mock ERC-20 Stablecoin (6 decimals) for Group 6 E-Commerce Payment Gateway demo.
 */
contract MockUSDC is ERC20 {
    constructor() ERC20("Mock USD Coin", "mUSDC") {
        _mint(msg.sender, 1_000_000 * 10 ** decimals());
    }

    function decimals() public pure override returns (uint8) {
        return 6;
    }

    /**
     * @dev Public faucet for testing/demo on Hardhat Local & Sepolia Testnet.
     */
    function faucet(address to, uint256 amount) external {
        _mint(to, amount);
    }
}

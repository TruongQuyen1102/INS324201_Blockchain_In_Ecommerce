import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';

export const Footer: React.FC = () => {
  const { openChat } = useApp();

  return (
    <footer className="bg-[#002761] text-white mt-auto">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <div>
            <h4 className="text-sm font-bold tracking-wide mb-3.5 text-white">Explore</h4>
            <ul className="space-y-2 text-sm text-[#BDD3F5]">
              <li>
                <Link to="/" className="hover:text-white">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/courses" className="hover:text-white">
                  Course Catalog
                </Link>
              </li>
              <li>
                <Link to="/my-learning" className="hover:text-white">
                  My Learning
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-white">
                  Shopping Cart
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold tracking-wide mb-3.5 text-white">Categories</h4>
            <ul className="space-y-2 text-sm text-[#BDD3F5]">
              <li>
                <Link to="/courses?category=BLOCKCHAIN" className="hover:text-white">
                  Blockchain &amp; Web3
                </Link>
              </li>
              <li>
                <Link to="/courses?category=WEB-DEV" className="hover:text-white">
                  Full-Stack Web Dev
                </Link>
              </li>
              <li>
                <Link to="/courses?category=DATA-SCI" className="hover:text-white">
                  Data Science &amp; AI
                </Link>
              </li>
              <li>
                <Link to="/courses?category=UI-UX" className="hover:text-white">
                  UI/UX Product Design
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold tracking-wide mb-3.5 text-white">Payments</h4>
            <ul className="space-y-2 text-sm text-[#BDD3F5]">
              <li>
                <Link to="/#stablecoin-payment" className="hover:text-white">
                  Stablecoin (USDT / USDC)
                </Link>
              </li>
              <li>
                <Link to="/#stablecoin-payment" className="hover:text-white">
                  VietQR Bank Transfer
                </Link>
              </li>
              <li>
                <Link to="/orders" className="hover:text-white">
                  Order History
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold tracking-wide mb-3.5 text-white">Account &amp; Support</h4>
            <ul className="space-y-2 text-sm text-[#BDD3F5]">
              <li>
                <Link to="/profile" className="hover:text-white">
                  Profile Settings
                </Link>
              </li>
              <li>
                <Link to="/notifications" className="hover:text-white">
                  Notifications
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openChat()}
                  className="hover:text-white cursor-pointer"
                >
                  Live Chat Support
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-5 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#9AB8E6]">
          <p>© 2026 Course Inc. All rights reserved.</p>
          <p>Group 6 — Stablecoin (ERC-20) BIP44 Payment Gateway &amp; Auto-Sweeping</p>
        </div>
      </div>
    </footer>
  );
};

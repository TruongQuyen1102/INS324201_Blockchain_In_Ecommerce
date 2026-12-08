import React from 'react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#002761] text-white mt-auto">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <div>
            <h4 className="text-sm font-bold tracking-wide mb-4 text-white">About</h4>
            <ul className="space-y-2.5 text-sm text-[#BDD3F5]">
              <li>
                <Link to="/" className="hover:text-white">
                  About Course
                </Link>
              </li>
              <li>
                <Link to="/courses" className="hover:text-white">
                  Become an Instructor
                </Link>
              </li>
              <li>
                <Link to="/courses" className="hover:text-white">
                  Careers
                </Link>
              </li>
              <li>
                <Link to="/courses" className="hover:text-white">
                  Engineering Blog
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold tracking-wide mb-4 text-white">Categories</h4>
            <ul className="space-y-2.5 text-sm text-[#BDD3F5]">
              <li>
                <Link to="/courses?category=WEB-DEV" className="hover:text-white">
                  Programming
                </Link>
              </li>
              <li>
                <Link to="/courses?category=BLOCKCHAIN" className="hover:text-white">
                  Blockchain
                </Link>
              </li>
              <li>
                <Link to="/courses?category=DATA-SCI" className="hover:text-white">
                  Data Science
                </Link>
              </li>
              <li>
                <Link to="/courses?category=UI-UX" className="hover:text-white">
                  UI/UX &amp; Cloud
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold tracking-wide mb-4 text-white">Payments</h4>
            <ul className="space-y-2.5 text-sm text-[#BDD3F5]">
              <li>
                <Link to="/courses" className="hover:text-white">
                  Stablecoin (ERC-20)
                </Link>
              </li>
              <li>
                <Link to="/courses" className="hover:text-white">
                  USDT &amp; USDC
                </Link>
              </li>
              <li>
                <Link to="/courses" className="hover:text-white">
                  VietQR &amp; Cards
                </Link>
              </li>
              <li>
                <Link to="/courses" className="hover:text-white">
                  Zero Conversion Fee
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold tracking-wide mb-4 text-white">Support</h4>
            <ul className="space-y-2.5 text-sm text-[#BDD3F5]">
              <li>
                <Link to="/orders" className="hover:text-white">
                  Help Center
                </Link>
              </li>
              <li>
                <Link to="/orders" className="hover:text-white">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link to="/orders" className="hover:text-white">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/profile" className="hover:text-white">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#9AB8E6]">
          <p>© 2026 Course Inc. All rights reserved.</p>
          <p>Group 6 — Stablecoin (ERC-20) BIP44 Payment Gateway &amp; Auto-Sweeping</p>
        </div>
      </div>
    </footer>
  );
};

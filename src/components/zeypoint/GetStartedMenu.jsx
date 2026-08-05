import React from 'react';
import { Link } from 'react-router-dom';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import { ChevronDown, UserPlus, LogIn } from 'lucide-react';

// Single "Get Started" button that opens a small menu with Create Account and
// Sign In — keeps the header clean on mobile (one button instead of two).
export default function GetStartedMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="px-4 py-2 text-sm font-semibold text-white bg-[#2E1A47] hover:bg-[#5A2AA8] rounded-lg transition-colors inline-flex items-center gap-1.5"
        >
          Get Started
          <ChevronDown className="w-4 h-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem asChild>
          <Link to="/login?mode=signup" className="flex items-center gap-2 cursor-pointer">
            <UserPlus className="w-4 h-4" /> Create Account
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/login?mode=login" className="flex items-center gap-2 cursor-pointer">
            <LogIn className="w-4 h-4" /> Sign In
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
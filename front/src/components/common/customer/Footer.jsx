import { Facebook, Instagram, Linkedin, Mail, MapPin, Phone } from "lucide-react";
import { NavLink, Link } from 'react-router-dom';

const Footer = () => {
    return (
        <footer className="bg-white text-black mt-0 pt-8">
            <div className="container max-w-screen-xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 px-8">
                <div>
                    {/* Logo + Heading */}
                    <div className="flex items-center mb-2 space-x-2">
                        <img
                            src="/src/assets/images/no-bg-logo.png"
                            alt="Gadget Mart Logo"
                            className="h-10 w-10 object-contain"
                        />
                        <h2 className="text-[18px] font-bold text-black">Gadget Mart</h2>
                    </div>

                    {/* Description */}
                    <p className="text-[16px] text-gray-700 mb-3">
                        Your one-stop shop for premium car parts and accessories.
                    </p>

                    {/* Social Icons */}
                    <div className="flex space-x-3 text-black">
                        <a
                            href="#"
                            className="transition-colors duration-200 hover:text-[#1C69D3]"
                        >
                            <Facebook className="w-5 h-5" />
                        </a>
                        <a
                            href="#"
                            className="transition-colors duration-200 hover:text-[#1C69D3]"
                        >
                            <Instagram className="w-5 h-5" />
                        </a>
                        <a
                            href="#"
                            className="transition-colors duration-200 hover:text-[#1C69D3]"
                        >
                            <Linkedin className="w-5 h-5" />
                        </a>
                    </div>
                </div>
                <div>
                    <h2 className="font-bold mb-2 text-[18px] text-black">Quick Links</h2>
                    <ul className="text-[16px] space-y-2 text-gray-700">
                        <li>
                            <NavLink to="/" className="hover:text-[#1C69D3] transition-colors duration-200">
                                Home
                            </NavLink>
                        </li>
                        <li>
                            <NavLink to="/shop" className="hover:text-[#1C69D3] transition-colors duration-200">
                                Shop
                            </NavLink>
                        </li>

                        <li>
                            <NavLink to="/about" className="hover:text-[#1C69D3] transition-colors duration-200">
                                About
                            </NavLink>
                        </li>
                        <li>
                            <NavLink to="/contact" className="hover:text-[#1C69D3] transition-colors duration-200">
                                Contact
                            </NavLink>
                        </li>
                    </ul>
                </div>

                <div>
                    <h2 className="font-bold text-[18px] mb-2 text-black">Contact Us</h2>
                    <div className="space-y-2 text-gray-700">
                        <p className="text-[16px] flex items-center space-x-2">
                            <Phone className="w-4 h-4" /> <span>9840922949</span>
                        </p>
                        <p className="text-[16px] flex items-center space-x-2">
                            <Mail className="w-4 h-4" /> <span>Gadget Mart2026@gmail.com</span>
                        </p>
                        <p className="text-[16px] flex items-center space-x-2">
                            <MapPin className="w-4 h-4" /> <span>44300 New Baneshwor, Kathmandu</span>
                        </p>
                    </div>
                </div>
            </div>
            <div className="text-center mt-6 border-t border-gray-300 pt-4 text-sm text-gray-700">
                © 2025 Gadget Mart. All rights reserved.
                <span className="mx-2">|</span>
                <Link to="/terms-and-conditions" className="hover:text-[#1C69D3] transition-colors duration-200">
                    Terms & Conditions
                </Link>
            </div>
        </footer>
    );
};

export default Footer;

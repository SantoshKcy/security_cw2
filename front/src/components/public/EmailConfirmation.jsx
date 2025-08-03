import { useLocation, Link } from "react-router-dom";
import { ToastContainer } from "react-toastify";

export default function EmailConfirmation() {
    const location = useLocation();
    const { email } = location.state || {};

    return (
        <div className="flex min-h-screen bg-gray-100 text-black font-inter justify-center items-center px-4 sm:px-6 lg:px-8 py-8 relative">
            {/* Logo in Top-Left */}
            <div className="absolute top-5 left-5">
                <Link to="/" className="flex items-center space-x-2">
                    <img
                        src="/src/assets/images/no-bg-logo-1.png"
                        alt="Gadget Mart Logo"
                        className="w-12 h-12 object-contain"
                    />
                    <span className="text-black text-xl font-semibold tracking-wide">
                        Gadget Mart
                    </span>
                </Link>
            </div>

            {/* Centered Form Section */}
            <div className="w-full max-w-md space-y-8 bg-white p-8 rounded-lg shadow-md text-center">
                <div className="space-y-3">
                    <p className="text-[16px] text-gray-600">Step 3 of 3</p>
                    <h1 className="text-3xl font-semibold">Verify Your Email</h1>
                </div>

                <p className="text-[16px] text-gray-600 leading-relaxed">
                    We sent an email to{" "}
                    <span className="text-black text-lg font-medium">
                        {email || "your email"}
                    </span>
                    .<br />
                    Just click on the link to complete your signup.
                </p>

                <p className="text-[16px]">
                    Need help?{" "}
                    <a href="/contact" className="text-[#1C69D3] hover:underline">
                        Contact Us
                    </a>
                </p>

                <p className="mt-10 text-sm text-gray-600">@2025 Gadget Mart</p>
            </div>

            <ToastContainer position="top-right" theme="light" autoClose={3000} hideProgressBar />
        </div>
    );
}

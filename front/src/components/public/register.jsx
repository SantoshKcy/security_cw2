import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";

export default function CreateAccount() {
    const navigate = useNavigate();

    const [fname, setFname] = useState("");
    const [lname, setLname] = useState("");
    const [errors, setErrors] = useState({ fname: "", lname: "" });
    const [loading, setLoading] = useState(false);
    const [isFormValid, setIsFormValid] = useState(false);

    // Check if form is valid whenever fname or lname changes
    useEffect(() => {
        setIsFormValid(fname.trim() !== "" && lname.trim() !== "");
    }, [fname, lname]);

    const handleNext = () => {
        let valid = true;
        const newErrors = { fname: "", lname: "" };

        if (!fname.trim()) {
            newErrors.fname = "Please enter first name.";
            valid = false;
        }

        if (!lname.trim()) {
            newErrors.lname = "Please enter last name.";
            valid = false;
        }

        setErrors(newErrors);

        if (valid) {
            setLoading(true);
            setTimeout(() => {
                navigate("/register-step2", { state: { fname, lname } });
            }, 1000);
        }
    };

    return (
        <div className="min-h-screen bg-gray-100 text-black font-inter flex flex-col items-center">
            {/* Logo in Top-Left */}
            <div className="absolute top-5 left-5">
                <Link to="/" className="flex items-center space-x-2">
                    <img
                        src="src/assets/images/no-bg-logo-1.png"
                        alt="Gadget Mart Logo"
                        className="w-12 h-12 object-contain"
                    />
                    <span className="text-black text-xl font-semibold tracking-wide">
                        Gadget Mart
                    </span>
                </Link>
            </div>

            {/* Centered Form */}
            <div className="flex flex-col justify-center items-center min-h-screen px-4 sm:px-8 w-full max-w-md">
                <div className="w-full space-y-6 bg-white p-8 rounded-lg shadow-md">
                    <div className="space-y-2">
                        <p className="text-[16px] text-gray-600">Step 1 of 3</p>
                        <h1 className="text-3xl font-semibold">Create Account</h1>
                    </div>

                    {/* First Name */}
                    <div>
                        <label className="block text-lg font-medium  text-black mb-1">First Name</label>
                        <input
                            type="text"
                            value={fname}
                            onChange={(e) => setFname(e.target.value)}
                            className="w-full text-[18px] px-4 py-2 bg-white rounded-md border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#1C69D3] transition"
                            placeholder="Enter your first name"
                        />
                        {errors.fname && (
                            <p className="text-red-500 text-sm mt-1">{errors.fname}</p>
                        )}
                    </div>

                    {/* Last Name */}
                    <div>
                        <label className="block text-lg font-medium  text-black mb-1">Last Name</label>
                        <input
                            type="text"
                            value={lname}
                            onChange={(e) => setLname(e.target.value)}
                            className="w-full text-[18px] px-4 py-2 bg-white rounded-md border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#1C69D3] transition"
                            placeholder="Enter your last name"
                        />
                        {errors.lname && (
                            <p className="text-red-500 text-sm mt-1">{errors.lname}</p>
                        )}
                    </div>

                    {/* Consent Text */}
                    <p className="text-[16px] text-gray-600 leading-relaxed">
                        By clicking ‘Next’, I understand and agree to Gadget Mart’ Privacy
                        Policy and Terms & Conditions for creating an account and I
                        authorize to contact me for account management purposes via the
                        contact information I provide.
                    </p>

                    {/* Next Button with Loading */}
                    <button
                        onClick={handleNext}
                        disabled={loading || !isFormValid}
                        className={`w-full py-2 text-[18px] flex justify-center items-center gap-2 rounded-md transition text-white ${
                            loading || !isFormValid
                                ? "bg-[#1C69D3] cursor-not-allowed opacity-50"
                                : "bg-[#1C69D3] hover:bg-[#1557B0]"
                        }`}
                    >
                        {loading ? (
                            <div className="flex justify-center items-center space-x-2">
                                <svg
                                    className="animate-spin h-5 w-5 text-white"
                                    viewBox="0 0 24 24"
                                >
                                    <circle
                                        className="opacity-25"
                                        cx="12"
                                        cy="12"
                                        r="10"
                                        stroke="currentColor"
                                        strokeWidth="4"
                                        fill="none"
                                    ></circle>
                                    <path
                                        className="opacity-75"
                                        fill="currentColor"
                                        d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                                    ></path>
                                </svg>
                                <span>Loading...</span>
                            </div>
                        ) : (
                            "Next"
                        )}
                    </button>
                </div>

                <p className="mt-10 text-sm text-gray-600">@2025 Gadget Mart</p>
            </div>
        </div>
    );
}

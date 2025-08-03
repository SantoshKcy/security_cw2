import { useNavigate } from "react-router-dom";

const Hero = () => {
  const navigate = useNavigate();

  return (
    <div
      className="flex items-center justify-center px-6 h-[500px] md:px-24 py-24 bg-[#101010] bg-cover bg-center relative"
      style={{ backgroundImage: `url(/src/assets/images/hero-bg.png)` }}
    >
      <div className="absolute inset-0 bg-black opacity-60 z-[1]" />
      <div className="md:w-1/2 text-center text-white z-[2]">
        <h1 className="text-3xl font-extrabold mb-4 whitespace-pre-line">
          Discover Cutting-Edge Tech at Gadget Mart
        </h1>
        <p className="text-lg text-white mb-6">
          Explore top-tier gadgets, innovative electronics, and accessories to elevate your tech experience.
        </p>
        <div className="flex justify-center space-x-4">
          <button
            onClick={() => navigate('/shop')}
            className="bg-[#1C69D3] text-white py-2 px-8 w-[195px] text-[18px] rounded-md"
          >
            Shop Now
          </button>
        </div>
      </div>
    </div>
  );
};

export default Hero;
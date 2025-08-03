import { NavLink } from 'react-router-dom';
import Footer from '../common/customer/Footer';
import Navbar from "../common/customer/Navbar";

export default function About() {
    return (
        <>
            <Navbar />
            <div className="min-h-screen bg-gray-100 text-black font-inter px-6 md:px-10 py-10">
                {/* Heading */}
                <div className="max-w-screen-xl mx-auto mb-12">
                    <h1 className="text-3xl font-bold mb-1 text-black">About Us</h1>
                    <nav className="text-sm text-gray-700 mb-4">
                        <NavLink to="/" className="hover:text-[#1C69D3] transition-colors duration-200">Home</NavLink>
                        <span className="mx-2">/</span>
                        <span className="text-black">About Us</span>
                    </nav>
                </div>

                {/* Our Story */}
                <div className="max-w-screen-xl mx-auto mb-16">
                    <div className="space-y-6">
                        <h2 className="text-2xl font-semibold text-black">Our Story</h2>
                        <p className="text-gray-700 text-[16px] leading-relaxed">
                            Gadget Mart was founded by a team of tech enthusiasts passionate about bringing the latest and greatest technology gadgets to consumers worldwide. What started as a small online store has grown into a comprehensive e-commerce platform dedicated to providing cutting-edge tech products with exceptional service.
                        </p>
                        <p className="text-gray-700 text-[16px] leading-relaxed">
                            We believe that technology should be accessible to everyone, which is why we've curated a diverse selection of gadgets ranging from smartphones and laptops to smart home devices and gaming accessories. Our mission is to be your trusted partner in discovering and acquiring the tech products that enhance your digital lifestyle.
                        </p>
                        <p className="text-gray-700 text-[16px] leading-relaxed">
                            Since our inception, we've served thousands of customers, helping them stay connected, productive, and entertained with the latest innovations in technology. Whether you're a student, professional, gamer, or tech enthusiast, Gadget Mart has everything you need to stay ahead in the digital world.
                        </p>
                    </div>
                </div>

                {/* Mission & Values */}
                <div className="max-w-screen-xl mx-auto mb-16">
                    <div className="space-y-6">
                        <h2 className="text-2xl font-semibold text-black">Our Mission & Values</h2>
                        <p className="text-gray-700 text-[16px] leading-relaxed">
                            Our mission is to provide a seamless and secure e-commerce experience, offering high-quality tech gadgets with exceptional customer service and competitive pricing. We strive to be the go-to destination for all your technology needs.
                        </p>
                        <div className="grid md:grid-cols-2 gap-8 mt-8">
                            <div className="space-y-4">
                                <h3 className="text-xl font-semibold text-black">Quality Assurance</h3>
                                <p className="text-gray-700 text-[16px] leading-relaxed">
                                    We partner with reputable brands and suppliers to ensure that every product in our catalog meets the highest quality standards. Each item is carefully selected and tested to provide you with reliable, durable, and innovative technology solutions.
                                </p>
                            </div>
                            <div className="space-y-4">
                                <h3 className="text-xl font-semibold text-black">Customer-Centric Approach</h3>
                                <p className="text-gray-700 text-[16px] leading-relaxed">
                                    Your satisfaction is our top priority. We provide comprehensive product information, detailed specifications, and honest reviews to help you make informed purchasing decisions. Our dedicated support team is always ready to assist you with any questions or concerns.
                                </p>
                            </div>
                            <div className="space-y-4">
                                <h3 className="text-xl font-semibold text-black">Secure Shopping</h3>
                                <p className="text-gray-700 text-[16px] leading-relaxed">
                                    Shop with confidence using our secure platform. We implement industry-standard encryption and security measures to protect your personal information and payment details. Your privacy and security are paramount to us.
                                </p>
                            </div>
                            <div className="space-y-4">
                                <h3 className="text-xl font-semibold text-black">Fast & Reliable Delivery</h3>
                                <p className="text-gray-700 text-[16px] leading-relaxed">
                                    We understand the excitement of receiving your new gadgets. That's why we offer fast and reliable shipping options to get your products to you as quickly as possible. Track your orders in real-time and enjoy hassle-free delivery.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Why Choose Us */}
                <div className="max-w-screen-xl mx-auto mb-16">
                    <div className="space-y-6">
                        <h2 className="text-2xl font-semibold text-black">Why Choose Gadget Mart?</h2>
                        <div className="grid md:grid-cols-3 gap-6 mt-8">
                            <div className="bg-white p-6 rounded-lg shadow-md">
                                <h3 className="text-lg font-semibold text-black mb-3">Wide Selection</h3>
                                <p className="text-gray-700 text-[16px] leading-relaxed">
                                    From the latest smartphones to smart home devices, we offer an extensive range of tech products to meet all your digital needs.
                                </p>
                            </div>
                            <div className="bg-white p-6 rounded-lg shadow-md">
                                <h3 className="text-lg font-semibold text-black mb-3">Competitive Pricing</h3>
                                <p className="text-gray-700 text-[16px] leading-relaxed">
                                    We work directly with manufacturers and suppliers to offer you the best prices without compromising on quality or service.
                                </p>
                            </div>
                            <div className="bg-white p-6 rounded-lg shadow-md">
                                <h3 className="text-lg font-semibold text-black mb-3">Expert Support</h3>
                                <p className="text-gray-700 text-[16px] leading-relaxed">
                                    Our team of tech experts is here to help you choose the right products and provide ongoing support for all your technology needs.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                
            </div>
            <Footer />
        </>
    );
}
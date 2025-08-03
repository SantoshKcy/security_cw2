import { Car, Disc, Gauge, Paintbrush } from "lucide-react";
import CountUp from "react-countup";
import { Link } from "react-router-dom";
import FeaturedCategories from "../common/customer/FeaturedCategories";
import Footer from "../common/customer/Footer";
import Hero from "../common/customer/Hero";
import Navbar from "../common/customer/Navbar";
import Product from "../common/customer/Product";

const Home = () => {
    return (
        <>
            <Navbar />
            <Hero />
            <FeaturedCategories />
            <Product tag="Trending" />
            <Product tag="Featured" />
            <Product tag="Best Seller" />

            
            <Footer />
        </>
    );
};

export default Home;

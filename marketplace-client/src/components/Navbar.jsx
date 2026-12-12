import { Link } from "react-router-dom";

export default function Navbar() {
    return (
        <nav>
            <h2>Online Marketplace</h2>
            <Link to="/">Home</Link>
        </nav>
    );
}
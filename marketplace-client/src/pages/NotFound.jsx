import { Link } from "react-router-dom";
import { EmptyState } from "../components/Feedback.jsx";

export default function NotFound() {
    return (
        <main className="container page">
            <EmptyState icon="🧭" title="We couldn't find that page">
                <Link to="/">Back to the homepage</Link>
            </EmptyState>
        </main>
    );
}

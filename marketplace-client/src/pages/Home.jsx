import { useEffect, useState } from "react";
import apiClient from "../api/apiClient.js";

export default function Home() {
    const [status, setStatus] = useState("Connecting...");

    useEffect(() => {
        apiClient.get("/health")
            .then(() => setStatus("Connected"))
            .catch(() => setStatus("Disconnected"));
    }, []);

    return (
        <main>
            <h1>Online Marketplace</h1>
            <p>Backend status: {status}</p>
        </main>
    );
}
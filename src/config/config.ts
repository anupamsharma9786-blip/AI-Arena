import dotenv from "dotenv";
dotenv.config()

const config = {
    GOOGLE_API_KEY: process.config.GOOGLE_API_KEY,
    MISTRAL_API_KEY: process.config.MISTRAL_API_KEY,
    COHERE_API_KEY: process.config.COHERE_API_KEY
}

export default config
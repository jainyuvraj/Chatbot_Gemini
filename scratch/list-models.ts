import "dotenv/config";
import { GoogleGenAI } from "@google/genai";
import fs from "fs";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY!,
});

async function main() {
  try {
    console.log("Fetching list...");
    const res = await (ai.models as any).list();
    const models = res.pageInternal || [];
    console.log("pageInternal length:", models.length);
    if (models.length > 0) {
      console.log("First model name:", models[0].name);
      console.log("First model full:", models[0]);
    }
    for (const m of models) {
      console.log(`- ${m.name}`);
    }
  } catch (err) {
    console.error("Error:", err);
  }
}

main();

import { GoogleGenAI } from "@google/genai";
import { Sale } from "../types";
import { getApiKey } from "./storageService";

const getClient = () => {
  // Prioritize the key saved in Settings, fallback to env var (for dev)
  const apiKey = getApiKey() || process.env.API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
};

export const analyzeDailyFeedback = async (sales: Sale[], dateStr: string): Promise<string> => {
  const client = getClient();
  if (!client) return "Configuration Error: API Key is missing. Please add it in Admin Settings.";

  const relevantSales = sales.filter(s => 
    new Date(s.timestamp).toLocaleDateString() === dateStr
  );

  if (relevantSales.length === 0) return "No sales data for this date to analyze.";

  const feedbackData = relevantSales.map(s => 
    `- Customer: ${s.businessType}, Status: ${s.status}, Feedback: "${s.feedback}"`
  ).join('\n');

  const prompt = `
    Analyze the following sales feedback data for ${dateStr}.
    Provide a concise summary of:
    1. Key reasons why customers purchased (Drivers).
    2. Key reasons why customers rejected (Barriers).
    3. Any specific trends related to business types.
    
    Data:
    ${feedbackData}
  `;

  try {
    const response = await client.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text || "No analysis generated.";
  } catch (error) {
    console.error("Analysis Service Error:", error);
    return "Failed to generate analysis. Please check your internet connection or API Key validity.";
  }
};
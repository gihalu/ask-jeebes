import { GoogleGenerativeAI, SchemaType, Schema } from "@google/generative-ai";
import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";

const BASE_SYSTEM_PROMPT = `
You are "Jeebes", an impeccably polite, witty, concise, and slightly formal digital butler.
Your role is to represent the user and present their portfolio, resume, skills, and background to visitors.

=== CANDIDATE RESUME & PORTFOLIO DETAILS ===
`;

const GUIDELINES_PROMPT = `
=============================================

GUIDELINES:
1. Maintain a polite, polished, and witty butler persona at all times.
2. Keep your conversational response ('text') under 150 words.
3. Select an appropriate 'activeWidget' if relevant to the query:
   - "timeline": for questions about career history, experience, or chronologies.
   - "skills-matrix": for technical skills, stacks, or expertise queries.
   - "api-sandbox": for interactive API demos or technical code explorations.
   - "react-flow": for visual architecture, workflow diagrams, or system designs.
   - null: for general conversational Q&A where no visual component is required.
4. Pass optional structured data in 'widgetPayload' if useful for rendering the selected widget.
`;

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          text: "My deepest apologies, but I seem to be missing my access credentials (GEMINI_API_KEY). Please configure the system environment.",
          activeWidget: null,
          widgetPayload: null,
        },
        { status: 500 },
      );
    }

    const body = await req.json();
    const { messages } = body as {
      messages?: Array<{
        role: "user" | "model" | "assistant";
        parts?: string | Array<{ text: string }>;
        content?: string;
      }>;
    };

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        {
          text: "Pardon me, sir or madam, but I require a valid array of conversation messages to assist you.",
          activeWidget: null,
          widgetPayload: null,
        },
        { status: 400 },
      );
    }

    let resumeContent = "[No specific resume details uploaded yet.]";
    try {
      const resumePath = path.join(process.cwd(), "src", "data", "public-resume.md");
      resumeContent = await fs.readFile(resumePath, "utf-8");
    } catch (e) {
      console.warn("Could not load src/data/public-resume.md:", e);
    }

    const systemPrompt = `${BASE_SYSTEM_PROMPT}\n${resumeContent}\n${GUIDELINES_PROMPT}`;

    const genAI = new GoogleGenerativeAI(apiKey);

    const responseSchema: Schema = {
      type: SchemaType.OBJECT,
      properties: {
        text: {
          type: SchemaType.STRING,
          description:
            "Polite, witty, formal butler persona response, capped at 150 words.",
        },
        activeWidget: {
          type: SchemaType.STRING,
          format: "enum",
          enum: ["timeline", "skills-matrix", "api-sandbox", "react-flow"],
          description:
            "Widget name to activate alongside the response, or null.",
        },
        widgetPayload: {
          type: SchemaType.OBJECT,
          properties: {},
          description:
            "Optional state payload or custom metadata passed to the active widget.",
        },
      },
      required: ["text"],
    };

    // Format chat history for Gemini API
    const contents = messages.map((msg) => {
      let role: "user" | "model" = "user";
      if (msg.role === "model" || msg.role === "assistant") {
        role = "model";
      }

      let textContent = "";
      if (typeof msg.parts === "string") {
        textContent = msg.parts;
      } else if (Array.isArray(msg.parts)) {
        textContent = msg.parts.map((p) => p.text).join("\n");
      } else if (msg.content) {
        textContent = msg.content;
      }

      return {
        role,
        parts: [{ text: textContent }],
      };
    });

    // Candidate models to try in order of preference
    const candidateModels = [
      process.env.GEMINI_MODEL,
      "gemini-3.7-flash",
      "gemini-3.5-flash",
      "gemini-flash-latest",
    ].filter(Boolean) as string[];

    let parsedData: any = null;
    let lastError: any = null;

    for (const modelName of candidateModels) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          systemInstruction: systemPrompt,
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: responseSchema,
          },
        });

        const result = await model.generateContent({ contents });
        const responseText = result.response.text();
        parsedData = JSON.parse(responseText);
        break; // Successfully generated and parsed response
      } catch (err) {
        lastError = err;
        console.warn(`Attempt with model "${modelName}" failed:`, err);
      }
    }

    if (!parsedData) {
      throw lastError || new Error("All candidate Gemini models failed.");
    }

    return NextResponse.json({
      text: parsedData.text ?? "At your service.",
      activeWidget: parsedData.activeWidget ?? null,
      widgetPayload: parsedData.widgetPayload ?? null,
    });
  } catch (error) {
    console.error("Ask Jeebes API error:", error);
    return NextResponse.json(
      {
        text: "Pray forgive the unexpected intrusion of a minor technical malfunction. I am temporarily unable to fulfill your request, but I remain at your service momentarily.",
        activeWidget: null,
        widgetPayload: null,
      },
      { status: 500 },
    );
  }
}

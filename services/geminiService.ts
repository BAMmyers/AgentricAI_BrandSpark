import { GoogleGenAI, Modality, GenerateContentResponse } from "@google/genai";

const API_KEY = process.env.API_KEY;
if (!API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const base64ToGenerativePart = (base64: string) => {
    const match = base64.match(/^data:(image\/.+);base64,(.+)$/);
    if (!match) {
        throw new Error("Invalid base64 string");
    }
    return {
        inlineData: {
            mimeType: match[1],
            data: match[2],
        },
    };
};

/**
 * Creates a base64-encoded PNG mask image.
 * The mask is black with a white circle at the specified coordinates.
 */
const createMask = (width: number, height: number, coords: { x: number, y: number }): string => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not create canvas context');

    // Black background
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, width, height);

    // White circle for the edit area
    ctx.fillStyle = 'white';
    // Use a radius relative to the image size for better scaling
    const radius = Math.min(width, height) * 0.15; // 15% of the smaller dimension
    ctx.beginPath();
    ctx.arc(coords.x, coords.y, radius, 0, 2 * Math.PI);
    ctx.fill();

    // Return as a base64 string, removing the "data:image/png;base64," prefix for the API
    return canvas.toDataURL('image/png');
};


export const generateIcon = async (prompt: string): Promise<string> => {
    const response = await ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: `A flat, minimalist, vector-style logo for a brand. The logo should be simple, clean, and memorable. Prompt: "${prompt}"`,
        config: {
            numberOfImages: 1,
            outputMimeType: 'image/png',
            aspectRatio: '1:1',
        },
    });

    if (!response.generatedImages?.[0]?.image?.imageBytes) {
        throw new Error("Icon generation failed. The model did not return an image.");
    }
    const base64ImageBytes: string = response.generatedImages[0].image.imageBytes;
    return `data:image/png;base64,${base64ImageBytes}`;
};

export const transformImage = async (base64Image: string, prompt: string): Promise<string> => {
    const imagePart = base64ToGenerativePart(base64Image);
    const textPart = { text: prompt };

    const response: GenerateContentResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image-preview',
        contents: { parts: [imagePart, textPart] },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });

    const imagePartResponse = response.candidates?.[0]?.content?.parts?.find(part => part.inlineData);
    if (!imagePartResponse?.inlineData?.data) {
        throw new Error("Image transformation failed. The model did not return an image.");
    }
    const base64ImageBytes: string = imagePartResponse.inlineData.data;
    return `data:${imagePartResponse.inlineData.mimeType};base64,${base64ImageBytes}`;
};

export const editIcon = async (base64Image: string, revisionPrompt: string, coords: { x: number; y: number }, dimensions: { width: number; height: number }): Promise<string> => {
    const imagePart = base64ToGenerativePart(base64Image);
    
    // Create the mask
    const maskBase64 = createMask(dimensions.width, dimensions.height, coords);
    const maskPart = base64ToGenerativePart(maskBase64);

    const textPart = { text: revisionPrompt };

    const response: GenerateContentResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image-preview',
        contents: {
            parts: [
                imagePart,
                maskPart,
                textPart
            ]
        },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });

    const imagePartResponse = response.candidates?.[0]?.content?.parts?.find(part => part.inlineData);
    if (!imagePartResponse?.inlineData?.data) {
        throw new Error("Image editing failed. The model did not return an image.");
    }
    const base64ImageBytes: string = imagePartResponse.inlineData.data;
    return `data:${imagePartResponse.inlineData.mimeType};base64,${base64ImageBytes}`;
};

export const generateLicense = async (brandName: string, authorName: string, allowCommercial: boolean, requireAttribution: boolean): Promise<string> => {
    const prompt = `
      Generate a software and brand license agreement for a project called "${brandName}" by "${authorName}".
      The license should be clear, concise, and easy to understand.

      Key terms to include:
      - Copyright holder: ${authorName} ('${brandName}')
      - Commercial use: ${allowCommercial ? 'Permitted' : 'Strictly prohibited without explicit written permission'}.
      - Attribution: ${requireAttribution ? 'Required. Any use of the brand or software must include a clear attribution to ${authorName} and a link to the original project if applicable.' : 'Not required, but appreciated'}.
      - Derivative works: Are derivative works allowed? Under what conditions? (e.g., non-commercial sharing, must use a different name).
      - Restrictions: Clearly state what is not allowed (e.g., removing copyright notices, redistribution under different terms).
      - Warranty and Liability: Include standard "AS IS" disclaimer of warranty and limitation of liability clauses.
      - Governing Law: Mention that the license is governed by the laws of the copyright holder's jurisdiction.

      Structure the output logically with a preamble and clear sections. Keep the tone professional but accessible.
      Do not include any introductory text like "Here is the license agreement". Start directly with the license title.
    `;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          temperature: 0.5,
        }
    });

    return response.text.trim();
};

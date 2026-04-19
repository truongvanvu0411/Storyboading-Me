import { GoogleGenAI, Type, Modality } from "@google/genai";
import { Scene } from '../types';

if (!process.env.API_KEY) {
    console.warn("API_KEY environment variable not set. Using a placeholder.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

/**
 * Converts a File object to a GoogleGenAI.Part object with base64 data.
 * @param file The file to convert.
 * @returns A promise that resolves to a GenAI Part.
 */
function fileToGenerativePart(file: File): Promise<{ inlineData: { data: string; mimeType: string; } }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      // The result includes the full data URI, so we split it to get just the base64 part.
      const base64Data = (reader.result as string).split(',')[1];
      if (base64Data) {
        resolve({
          inlineData: {
            data: base64Data,
            mimeType: file.type,
          },
        });
      } else {
        reject(new Error("Failed to read file as base64."));
      }
    };
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(file);
  });
}


const storyboardSchema = {
  type: Type.OBJECT,
  properties: {
    scenes: {
      type: Type.ARRAY,
      description: 'An array of scenes for the music video storyboard.',
      items: {
        type: Type.OBJECT,
        properties: {
          part: {
            type: Type.STRING,
            description: 'The part of the song this scene belongs to (e.g., "Intro", "Verse 1", "Chorus").',
          },
          timecode: {
            type: Type.STRING,
            description: 'Estimated timecode for the scene, e.g., "0:15 - 0:30".',
          },
          description: {
            type: Type.STRING,
            description: 'A vivid, visual description of the scene, camera angles, and action.',
          },
          cameraMovement: {
            type: Type.STRING,
            description: 'Specific camera movement (e.g., "Slow pan left", "Zoom in on face", "Handheld tracking shot").',
          },
          assets: {
            type: Type.STRING,
            description: 'Key props, objects, or set elements required for the scene (e.g., "Vintage microphone", "Red umbrella", "Neon sign").',
          },
          setting: {
            type: Type.STRING,
            description: 'The environment or location where the scene takes place (e.g., "Abandoned warehouse", "Sunny beach", "Cyberpunk city street").',
          },
          lighting: {
            type: Type.STRING,
            description: 'The lighting conditions and mood (e.g., "Golden hour", "Harsh fluorescent", "Soft moonlight", "Neon glow").',
          },
          characterExpression: {
            type: Type.STRING,
            description: 'The emotional state and facial expression of the character (e.g., "Melancholic stare", "Joyful laughter", "Determined grit").',
          },
          lyrics: {
            type: Type.STRING,
            description: 'The corresponding lyrics for this scene.',
          },
        },
        required: ['part', 'timecode', 'description', 'cameraMovement', 'assets', 'setting', 'lighting', 'characterExpression', 'lyrics'],
      },
    },
  },
  required: ['scenes'],
};

export async function generateStoryboardStructure(lyrics: string, concept: string, storyIdea: string, audioFile: File | null, language: string): Promise<Omit<Scene, 'id' | 'imageUrl' | 'isGeneratingImage'>[]> {
  const jsonStructure = `
  {
    "scenes": [
      {
        "part": "Intro",
        "timecode": "0:00 - 0:15",
        "description": "...",
        "cameraMovement": "...",
        "assets": "...",
        "setting": "...",
        "lighting": "...",
        "characterExpression": "...",
        "lyrics": "..."
      }
    ]
  }
  `;

  const commonContext = `
    **Music Video Concept:** ${concept}
    ${storyIdea ? `**Story Idea / Plot:** ${storyIdea}` : ''}

    **Song Lyrics:**
    ---
    ${lyrics}
    ---
  `;

  const promptText = audioFile ?
    `You are an expert music video director. Create a storyboard based on lyrics, concept, ${storyIdea ? 'story idea,' : ''} and the audio track.
    Listen to the audio to match its tempo and atmosphere. 
    Break the song into parts (Intro, Verse, Chorus, etc.). Create 1-2 distinct scenes per part, targeting 10-15 total scenes.
    Ensure every scene aligns with the music and narrative. ${storyIdea ? 'Integrate the story idea throughout.' : ''}
    
    For each scene, provide:
    - **Description**: Visual action.
    - **Camera Movement**: Cinematic motion.
    - **Assets**: Key props.
    - **Setting**: Environment.
    - **Lighting**: Mood/setup.
    - **Character Expression**: Emotion.

    ${commonContext}

    **IMPORTANT:** Output content MUST be in **${language}**.
    Output strictly valid JSON:
    ${jsonStructure}` :
    `You are an expert music video director. Create a storyboard based on lyrics, concept, ${storyIdea ? 'and story idea.' : ''}.
    Break the song into logical parts (Intro, Verse, Chorus, etc.). Create 1-2 distinct visual scenes per part, targeting 10-15 total scenes.
    Each scene must be vivid and descriptive. ${storyIdea ? 'Integrate the story idea throughout.' : ''}

    For each scene, provide:
    - **Description**: Visual action.
    - **Camera Movement**: Cinematic motion.
    - **Assets**: Key props.
    - **Setting**: Environment.
    - **Lighting**: Mood/setup.
    - **Character Expression**: Emotion.

    ${commonContext}

    **IMPORTANT:** Output content MUST be in **${language}**.
    Output strictly valid JSON:
    ${jsonStructure}`;

  const contentParts: any[] = [{ text: promptText }];

  if (audioFile) {
      try {
          const audioPart = await fileToGenerativePart(audioFile);
          contentParts.push(audioPart);
      } catch (error) {
          console.error("Error processing audio file:", error);
          throw new Error("Could not process the uploaded audio file.");
      }
  }


  try {
    // 180s timeout (3 minutes)
    const timeoutMsg = audioFile 
      ? "Request timed out. The audio file might be too large or complex. Please try a shorter clip or compress the audio." 
      : "Request timed out while generating the storyboard. The lyrics or concept might be too long, or the service is temporarily slow. Please try again or simplify the input.";
      
    const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error(timeoutMsg)), 180000));

    const apiCall = ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts: contentParts },
      config: {
        responseMimeType: 'application/json',
      },
    });

    const response = await Promise.race([apiCall, timeoutPromise]) as any;

    const cleanedText = response.text.replace(/```json|```/g, '').trim();
    const jsonResponse = JSON.parse(cleanedText);
    return jsonResponse.scenes || [];
  } catch (error) {
    console.error("Error generating storyboard structure:", error);
    throw new Error(error instanceof Error ? error.message : "Failed to generate storyboard.");
  }
}

function processBase64Image(dataUrl: string): { inlineData: { data: string, mimeType: string } } {
    const [header, base64Data] = dataUrl.split(',');
    if (!header || !base64Data) {
        throw new Error("Invalid image format.");
    }
    const mimeTypeMatch = header.match(/:(.*?);/);
    if (!mimeTypeMatch || !mimeTypeMatch[1]) {
        throw new Error("Could not determine MIME type.");
    }
    return {
        inlineData: {
            data: base64Data,
            mimeType: mimeTypeMatch[1]
        }
    };
}

export async function generateSceneImage(
    description: string, 
    cameraMovement: string,
    assets: string,
    setting: string,
    lighting: string,
    characterExpression: string,
    styleReferenceImage: string | null,
    characterReferenceImage: string | null,
    referencedSceneImage: string | null
): Promise<string> {
    const parts: any[] = [];
    let promptInstructions = `Create a cinematic, visually stunning image for a music video storyboard. The aspect ratio must be 16:9.\n`;
    
    // Add prompt instructions regarding references
    if (styleReferenceImage && characterReferenceImage) {
        promptInstructions += `
        REFERENCE IMAGE 1 is the **Style Reference**. The generated image must strictly match this artistic style, color palette, and mood.
        REFERENCE IMAGE 2 is the **Character Reference**. The generated image must feature the main character shown in this image. Maintain their facial features, hairstyle, and clothing style.
        Mix these two: put the Character from Image 2 into the Style of Image 1.
        `;
    } else if (styleReferenceImage) {
        promptInstructions += `
        REFERENCE IMAGE 1 is the **Style Reference**. The generated image must strictly match the artistic style, color palette, camera style, and overall mood of this image. Do not just copy the composition, but apply the style to the new scene.
        `;
    } else if (characterReferenceImage) {
        promptInstructions += `
        REFERENCE IMAGE 1 is the **Character Reference**. The generated image must feature the main character shown in this image. Maintain their facial features, hairstyle, and clothing style in the new scene.
        `;
    }

    if (referencedSceneImage) {
        promptInstructions += `
        ADDITIONAL REFERENCE IMAGE: This is a previous scene in the storyboard. Use it as context for continuity in terms of environment, lighting, and character appearance, but ensure the new image matches the specific description below.
        `;
    }

    promptInstructions += `
    \n**Scene Details:**
    - **Description:** ${description}
    - **Setting/Environment:** ${setting} (Detailed background and atmosphere).
    - **Lighting:** ${lighting} (Specific lighting setup and mood).
    - **Camera Movement:** ${cameraMovement} (Simulate this camera effect in the static image, e.g., motion blur for speed, wide angle for scope).
    - **Key Assets/Props:** ${assets} (Ensure these items are visible and integrated naturally).
    - **Character Expression:** ${characterExpression} (The character's face and body language must convey this emotion strongly).
    `;

    // Push the text prompt first
    parts.push({ text: promptInstructions });

    // Push images in specific order based on the logic above
    if (styleReferenceImage) {
        parts.push(processBase64Image(styleReferenceImage));
    }
    
    if (characterReferenceImage) {
        parts.push(processBase64Image(characterReferenceImage));
    }

    if (referencedSceneImage) {
        parts.push(processBase64Image(referencedSceneImage));
    }

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });

        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData) {
                const base64ImageBytes: string = part.inlineData.data;
                // Assuming jpeg output for consistency.
                return `data:image/jpeg;base64,${base64ImageBytes}`;
            }
        }
        throw new Error("No image data found in the AI response.");

    } catch (error) {
        console.error("Error generating scene image:", error);
        throw new Error("Failed to generate image. The AI might be busy or the content policy was triggered.");
    }
}

export interface Scene {
  id: string;
  part: string;
  timecode: string;
  description: string;
  cameraMovement: string;
  assets: string;
  characterExpression: string;
  setting: string;
  lighting: string;
  lyrics: string;
  imageUrl?: string;
  isGeneratingImage?: boolean;
}

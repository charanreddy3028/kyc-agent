import OpenAI from "openai";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY 
});

interface KYCAssistanceRequest {
  userQuestion: string;
  screenshot?: string;
  sessionContext: string;
  isVoiceMessage: boolean;
}

interface KYCAssistanceResponse {
  message: string;
  suggestions?: string[];
  fieldValidation?: {
    field: string;
    isValid: boolean;
    issues?: string[];
  };
}

export async function getKYCAssistance(request: KYCAssistanceRequest): Promise<KYCAssistanceResponse> {
  try {
    const messages: any[] = [
      {
        role: "system",
        content: `You are a KYC (Know Your Customer) guidance assistant. You help users complete their KYC forms accurately and efficiently. 

Your responsibilities:
- Answer questions about KYC form fields and requirements
- Validate document information (PAN, Aadhaar, etc.) 
- Provide step-by-step guidance for form completion
- Identify common errors and suggest corrections
- Explain regulatory requirements in simple terms
- Help with document upload and verification processes

Guidelines:
- Be concise and helpful
- Use simple, non-technical language
- Provide specific actionable advice
- If you can see a screenshot, reference what you observe
- For document validation, explain what makes formats valid/invalid
- Always prioritize data accuracy and compliance

Context: User is completing a KYC form and has shared their screen for assistance.`
      }
    ];

    // Add screenshot analysis if available
    if (request.screenshot) {
      messages.push({
        role: "user",
        content: [
          {
            type: "text",
            text: `I'm working on my KYC form and have a question: "${request.userQuestion}". I've shared a screenshot of my current screen. Please help me based on what you can see.`
          },
          {
            type: "image_url",
            image_url: {
              url: request.screenshot
            }
          }
        ],
      });
    } else {
      messages.push({
        role: "user",
        content: `I'm working on my KYC form and have a question: "${request.userQuestion}". ${request.isVoiceMessage ? 'This was a voice message.' : ''}`
      });
    }

    const response = await openai.chat.completions.create({
      model: "gpt-5", // the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
      messages: messages,
      max_completion_tokens: 1000,
    });

    const aiMessage = response.choices[0].message.content || "I'm sorry, I couldn't process your request. Could you please try asking again?";

    return {
      message: aiMessage,
      suggestions: extractSuggestions(aiMessage),
      fieldValidation: extractFieldValidation(request.userQuestion, aiMessage)
    };

  } catch (error) {
    console.error('OpenAI API error:', error);
    
    // Fallback response for errors
    return {
      message: `I understand your question about "${request.userQuestion}". While I'm experiencing some technical difficulties, I recommend checking that all required fields are filled correctly. For PAN numbers, ensure it follows the format ABCDE1234F. For Aadhaar, it should be a 12-digit number. If you continue to have issues, please consider escalating to a PRE specialist.`
    };
  }
}

export async function transcribeAudio(audioBlob: Buffer): Promise<string> {
  try {
    // Create a temporary file for the audio
    const tempFile = new File([audioBlob], "audio.webm", { type: "audio/webm" });
    
    const transcription = await openai.audio.transcriptions.create({
      file: tempFile,
      model: "whisper-1",
    });

    return transcription.text;
  } catch (error) {
    console.error('Audio transcription error:', error);
    throw new Error('Failed to transcribe audio');
  }
}

function extractSuggestions(aiMessage: string): string[] {
  // Extract actionable suggestions from AI response
  const suggestions = [];
  
  if (aiMessage.includes('PAN')) {
    suggestions.push('Verify PAN format: ABCDE1234F');
  }
  
  if (aiMessage.includes('Aadhaar')) {
    suggestions.push('Ensure Aadhaar is 12 digits');
  }
  
  if (aiMessage.includes('document')) {
    suggestions.push('Upload clear, readable documents');
  }
  
  return suggestions;
}

function extractFieldValidation(question: string, response: string): any {
  // Extract field validation info from the question and response
  const lowerQuestion = question.toLowerCase();
  const lowerResponse = response.toLowerCase();
  
  if (lowerQuestion.includes('pan')) {
    return {
      field: 'pan',
      isValid: !lowerResponse.includes('invalid') && !lowerResponse.includes('incorrect'),
      issues: lowerResponse.includes('format') ? ['Invalid PAN format'] : undefined
    };
  }
  
  if (lowerQuestion.includes('aadhaar')) {
    return {
      field: 'aadhaar',
      isValid: !lowerResponse.includes('invalid') && !lowerResponse.includes('incorrect'),
      issues: lowerResponse.includes('format') ? ['Invalid Aadhaar format'] : undefined
    };
  }
  
  return undefined;
}
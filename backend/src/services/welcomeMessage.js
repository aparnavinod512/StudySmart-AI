import { callOllama } from './ollamaService.js';

/**
 * Get time-based greeting
 */
function getTimeBasedGreeting() {
  const hour = new Date().getHours();

  if (hour >= 5 && hour < 12) {
    return 'morning';
  } else if (hour >= 12 && hour < 17) {
    return 'afternoon';
  } else if (hour >= 17 && hour < 21) {
    return 'evening';
  } else {
    return 'night';
  }
}

/**
 * Get day of week
 */
function getDayInfo() {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const day = new Date().getDay();
  return days[day];
}

/**
 * Generate a dynamic welcome message using Ollama
 * @param {Object} user - User object with name, email, role
 * @returns {Promise<string>} - Generated welcome message
 */
export async function generateWelcomeMessage(user) {
  try {
    const timeOfDay = getTimeBasedGreeting();
    const dayOfWeek = getDayInfo();
    const currentDate = new Date().toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });

    const prompt = `Generate a warm, friendly, and professional welcome message for a user logging into a document Q&A chatbot system.

User Details:
- Name: ${user.name}
- Role: ${user.role}
- Time of day: ${timeOfDay}
- Day: ${dayOfWeek}
- Date: ${currentDate}

Requirements:
- Start with "Good ${timeOfDay}, ${user.name}!"
- Make it personal and contextual to the time/day
- Keep it to 1-2 sentences maximum
- Be encouraging and friendly
- No emojis
- Professional tone
${user.role === 'admin' ? '- Acknowledge their admin role subtly' : ''}

Generate only the welcome message, nothing else.`;

    const welcomeMessage = await callOllama(prompt, 0.8, 100);

    // Clean up the response (remove extra quotes or formatting)
    return welcomeMessage.trim().replace(/^["']|["']$/g, '');

  } catch (error) {
    console.error('Error generating welcome message:', error);

    // Fallback to simple message if Ollama fails
    const timeOfDay = getTimeBasedGreeting();
    return `Good ${timeOfDay}, ${user.name}! Welcome back to the Document Q&A Chatbot.`;
  }
}

/**
 * Generate a quick welcome message (non-AI fallback)
 * @param {Object} user - User object
 * @returns {string} - Simple welcome message
 */
export function getSimpleWelcomeMessage(user) {
  const timeOfDay = getTimeBasedGreeting();
  const greetings = {
    morning: [
      `Good morning, ${user.name}! Ready to explore your documents?`,
      `Good morning, ${user.name}! Hope you have a productive day ahead.`,
      `Good morning, ${user.name}! Let's make today count.`
    ],
    afternoon: [
      `Good afternoon, ${user.name}! How can I assist you today?`,
      `Good afternoon, ${user.name}! Welcome back.`,
      `Good afternoon, ${user.name}! Ready to dive into your documents?`
    ],
    evening: [
      `Good evening, ${user.name}! Still working hard?`,
      `Good evening, ${user.name}! Welcome back.`,
      `Good evening, ${user.name}! Let's get some work done.`
    ],
    night: [
      `Working late, ${user.name}? Welcome back.`,
      `Good night, ${user.name}! Burning the midnight oil?`,
      `Hello ${user.name}! Late night session?`
    ]
  };

  const messages = greetings[timeOfDay] || greetings.afternoon;
  const randomIndex = Math.floor(Math.random() * messages.length);
  return messages[randomIndex];
}

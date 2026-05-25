import { useEffect, useState, useRef } from 'react';
import { MessageCircle, X, Send, Bot, User as UserIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { apiChatGroq, type ChatGroqMessage } from '../../lib/api';

const ISKOLARLINK_SYSTEM_PROMPT = `You are the IskolarLink Assistant for NEMSU scholarship applicants.
Answer in clear, friendly, short paragraphs. Help with: scholarship qualifications, required documents, deadlines, how to apply, application statuses, account/login issues, announcements, and profile updates.
If you do not know exact dates, slot counts, or a student's personal application outcome, tell them to check the Scholarships page, My Applications, or contact the scholarship office for confirmation.
Never mention APIs, servers, AI models, or technical errors.`;

const UNKNOWN_ANSWER =
  'I recommend checking the scholarship details page in the app or contacting the NEMSU Scholarship Office for confirmation on that question.';

type FaqRule = {
  keywords: string[];
  answer: string;
};

/** More specific rules first; longer keyword phrases score higher in matching. */
const FAQ_RULES: FaqRule[] = [
  {
    keywords: [
      'forgot password',
      'forgot my password',
      'reset password',
      'change password',
      'password reset',
      'cannot login',
      "can't login",
      'cant login',
      'login problem',
      'log in problem',
      'wrong password',
      'invalid password',
      'account locked',
    ],
    answer:
      'For login issues, double-check that you are using the correct email and password. Passwords are case-sensitive. If you recently registered, use the same email and password you signed up with. If you still cannot sign in, contact the scholarship office or system administrator so your account can be verified.',
  },
  {
    keywords: [
      'more than one scholarship',
      'multiple scholarship',
      'multiple scholarships',
      'apply twice',
      'two scholarship',
      'several scholarship',
      'another scholarship',
    ],
    answer:
      'You may apply for more than one scholarship if you meet each program’s qualifications. Open Scholarships, review the criteria for each posting, and submit a separate application for each program you are eligible for. Track all submissions under My Applications.',
  },
  {
    keywords: [
      'why rejected',
      'why was rejected',
      'application rejected',
      'got rejected',
      'rejection reason',
      'denied application',
    ],
    answer:
      'If your application was rejected, the scholarship office may have found that requirements were incomplete, criteria were not met, or slots were filled. Check your application timeline in My Applications for any notes. For the specific reason, contact the scholarship office directly.',
  },
  {
    keywords: [
      'what does pending mean',
      'pending mean',
      'status pending',
      'still pending',
    ],
    answer:
      'Pending means your application has been submitted and is waiting to be reviewed by the scholarship office. You do not need to resubmit unless you are asked to update documents. Check My Applications for status changes.',
  },
  {
    keywords: [
      'under review',
      'what does under review',
      'screened',
      'what does approved mean',
      'what does rejected mean',
    ],
    answer:
      'Common statuses: Pending (submitted, awaiting review), Under Review (being evaluated), Screened (initial review completed), Approved (accepted as a beneficiary), Rejected (not selected). Open My Applications to see your current status and timeline.',
  },
  {
    keywords: [
      'check application status',
      'check my status',
      'how do i check',
      'track application',
      'track my application',
      'where is my application',
      'application status',
      'my application status',
    ],
    answer:
      'Go to My Applications in your student portal. Each submission shows its current status and timeline. Status updates appear there when the scholarship office processes your application.',
  },
  {
    keywords: [
      'qualification',
      'qualifications',
      'who can apply',
      'eligible',
      'eligibility',
      'am i qualified',
      'academic standing',
      'financial need',
      'gpa requirement',
      'who is eligible',
    ],
    answer:
      'Qualifications depend on each scholarship program. Common factors include enrollment status, course or program, year level, GPA or academic standing, financial need, residency, and other criteria set by the scholarship office. Open a scholarship on the Scholarships page to read its specific requirements before applying.',
  },
  {
    keywords: [
      'document',
      'documents',
      'documentary',
      'required documents',
      'what documents',
      'papers needed',
      'what do i need to submit',
      'upload requirements',
      'certificate of indigency',
      'certificate of registration',
      'transcript',
      'proof of income',
      'school id',
      'valid id',
      'application form',
    ],
    answer:
      'Required documents vary by scholarship. Common examples include a completed application form, school ID, Certificate of Registration or Enrollment (COR), grades or transcript, Certificate of Indigency, proof of income, and a valid government ID. Always check the scholarship details page for the exact list before you apply, then upload files in the application form.',
  },
  {
    keywords: [
      'when is the deadline',
      'application deadline',
      'deadline',
      'due date',
      'last day to apply',
      'closing date',
      'application period',
      'when can i apply until',
    ],
    answer:
      'Deadlines are different for each scholarship posting. Open Scholarships, select the program you are interested in, and check the deadline shown on its details page. You can also see your own submission dates in My Applications.',
  },
  {
    keywords: [
      'how to apply',
      'how can i apply',
      'how do i apply',
      'application process',
      'application procedure',
      'steps to apply',
      'submit application',
      'apply now',
      'where to apply',
    ],
    answer:
      'General steps: (1) Create an account and log in, (2) open Scholarships and browse available programs, (3) review qualifications and required documents, (4) click Apply and complete the form, (5) upload required documents, (6) review and submit, (7) monitor status under My Applications.',
  },
  {
    keywords: [
      'scholarship available',
      'scholarships available',
      'available scholarship',
      'open scholarship',
      'list of scholarship',
      'what scholarship',
    ],
    answer:
      'Available programs are listed on the Scholarships page. Each posting includes description, deadline, slots, benefits, and eligibility criteria.',
  },
  {
    keywords: [
      'announcement',
      'announcements',
      'grant release',
      'next grant release',
    ],
    answer:
      'Announcements are posted by the scholarship office and may include general updates or grant release schedules. Check the Announcements page and your notifications for the latest information.',
  },
  {
    keywords: [
      'grant released',
      'transaction history',
      'grant release details',
    ],
    answer:
      'When a grant is released for your approved application, details may appear on your application details page. Grant release schedules may also be posted as announcements.',
  },
  {
    keywords: [
      'application history',
      'past scholarship',
      'archived application',
      'view history',
    ],
    answer:
      'You can view past records under My Applications (including history for ended or closed scholarships). Archived applications remain available for your reference.',
  },
  {
    keywords: [
      'update profile',
      'edit profile',
      'change profile',
      'student profile',
    ],
    answer:
      'Open Profile in your portal to update information such as name, avatar, course or program, year level, phone number, and address. Keep your profile accurate so eligibility checks work correctly when you apply.',
  },
  {
    keywords: ['hello', 'hi', 'hey', 'good morning', 'good afternoon', 'help', 'assist'],
    answer:
      'Hello! I am the IskolarLink Assistant. I can help with qualifications, documents, deadlines, how to apply, application status, and account questions. What would you like to know?',
  },
];

function scoreFaqMatch(normalizedInput: string, rule: FaqRule): number {
  let score = 0;
  for (const keyword of rule.keywords) {
    const phrase = keyword.toLowerCase();
    if (normalizedInput.includes(phrase)) {
      score += phrase.split(/\s+/).length;
    }
  }
  return score;
}

function getFaqResponse(input: string): { text: string; matched: boolean } {
  const normalized = input.toLowerCase().trim();
  let bestScore = 0;
  let bestAnswer = '';

  for (const rule of FAQ_RULES) {
    const score = scoreFaqMatch(normalized, rule);
    if (score > bestScore) {
      bestScore = score;
      bestAnswer = rule.answer;
    }
  }

  if (bestScore > 0) {
    return { text: bestAnswer, matched: true };
  }

  return { text: UNKNOWN_ANSWER, matched: false };
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

interface Message {
  id: string;
  text: string;
  sender: 'bot' | 'user';
}

export function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: 'Hi! I am the IskolarLink Assistant. Ask me about qualifications, documents, deadlines, how to apply, or your application status.',
      sender: 'bot',
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const requestInFlightRef = useRef(false);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const appendBotMessage = (text: string) => {
    setMessages((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        text,
        sender: 'bot',
      },
    ]);
  };

  const handleSend = async () => {
    const text = input.trim();
    if (!text || requestInFlightRef.current) return;

    requestInFlightRef.current = true;

    const userMsg: Message = {
      id: Date.now().toString(),
      text,
      sender: 'user',
    };
    const historyForApi = [...messages, userMsg];

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    const faq = getFaqResponse(text);

    try {
      if (faq.matched) {
        await delay(400);
        appendBotMessage(faq.text);
        return;
      }

      const groqMessages: ChatGroqMessage[] = [
        { role: 'system', content: ISKOLARLINK_SYSTEM_PROMPT },
        ...historyForApi.map((m) => ({
          role: m.sender === 'user' ? ('user' as const) : ('assistant' as const),
          content: m.text,
        })),
      ];

      const reply = await apiChatGroq(groqMessages);
      appendBotMessage(reply.trim());
    } catch (err) {
      console.error('[IskolarLink chatbot]', err);
      const fallback = getFaqResponse(text);
      appendBotMessage(fallback.text);
    } finally {
      setIsTyping(false);
      requestInFlightRef.current = false;
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className={`fixed bottom-6 right-6 p-4 bg-sky-600 text-white rounded-full shadow-lg hover:bg-sky-700 transition-transform hover:scale-105 z-40 ${isOpen ? 'hidden' : 'flex'}`}
        aria-label="Open IskolarLink Assistant"
      >
        <MessageCircle className="w-6 h-6" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-6 right-6 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-gray-200 z-50 flex flex-col overflow-hidden"
            style={{ height: '500px', maxHeight: '80vh' }}
          >
            <div className="bg-sky-600 p-4 flex items-center justify-between text-white">
              <div className="flex items-center gap-2">
                <Bot className="w-6 h-6" />
                <div>
                  <h3 className="font-semibold">IskolarLink Assistant</h3>
                  <p className="text-xs text-sky-100">
                    Scholarship help · instant answers
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-sky-100 hover:text-white transition-colors"
                aria-label="Close chat"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 p-4 overflow-y-auto bg-gray-50 flex flex-col gap-3">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-2 max-w-[85%] ${msg.sender === 'user' ? 'self-end flex-row-reverse' : 'self-start'}`}
                >
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${msg.sender === 'bot' ? 'bg-sky-100 text-sky-600' : 'bg-gray-200 text-gray-600'}`}
                  >
                    {msg.sender === 'bot' ? (
                      <Bot className="w-4 h-4" />
                    ) : (
                      <UserIcon className="w-4 h-4" />
                    )}
                  </div>
                  <div
                    className={`p-3 rounded-2xl text-sm whitespace-pre-wrap ${msg.sender === 'user' ? 'bg-sky-600 text-white rounded-tr-none' : 'bg-white border border-gray-200 text-gray-800 rounded-tl-none'}`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
              {isTyping && (
                <div className="flex gap-2 max-w-[85%] self-start">
                  <div className="w-8 h-8 rounded-full bg-sky-100 text-sky-600 flex items-center justify-center flex-shrink-0">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="p-4 rounded-2xl bg-white border border-gray-200 rounded-tl-none flex gap-1">
                    <div
                      className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                      style={{ animationDelay: '0ms' }}
                    />
                    <div
                      className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                      style={{ animationDelay: '150ms' }}
                    />
                    <div
                      className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                      style={{ animationDelay: '300ms' }}
                    />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="p-3 bg-white border-t border-gray-200">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                  placeholder="Ask about scholarships, documents, deadlines..."
                  className="flex-1 px-3 py-2 bg-gray-100 border-transparent rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-colors"
                />
                <button
                  onClick={handleSend}
                  disabled={!input.trim() || isTyping}
                  className="p-2 bg-sky-600 text-white rounded-full hover:bg-sky-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  aria-label="Send message"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

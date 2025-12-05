import { GoogleGenAI } from "@google/genai";

document.addEventListener('DOMContentLoaded', () => {

    // --- Image Slider Logic (Carousel) ---
    // Moved to top to ensure it runs even if Chat API fails.
    const sliderContainer = document.getElementById('image-slider-container');
    const sliderTrack = document.getElementById('slider-track');
    
    if (sliderContainer && sliderTrack) {
        // Select direct children as slides
        const slides = sliderTrack.children;
        const prevBtn = document.getElementById('prev-slide');
        const nextBtn = document.getElementById('next-slide');
        let currentSlide = 0;
        let slideInterval = null;
        const totalSlides = slides.length;

        if (totalSlides > 0) {
            const updateSliderPosition = () => {
                // In LTR mode inside the container, 0% is start, -100% is second slide, etc.
                sliderTrack.style.transform = `translateX(-${currentSlide * 100}%)`; 
            };

            const nextSlide = () => {
                currentSlide = (currentSlide + 1) % totalSlides;
                updateSliderPosition();
            };
            
            const prevSlide = () => {
                currentSlide = (currentSlide - 1 + totalSlides) % totalSlides;
                updateSliderPosition();
            };

            const startSlider = () => {
                if (slideInterval) clearInterval(slideInterval);
                slideInterval = setInterval(nextSlide, 5000);
            };

            const stopSlider = () => {
                if (slideInterval) {
                    clearInterval(slideInterval);
                    slideInterval = null;
                }
            };
            
            // Event Listeners for Buttons
            if (nextBtn) {
                nextBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    stopSlider();
                    nextSlide();
                    startSlider();
                });
            }

            if (prevBtn) {
                prevBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    stopSlider();
                    prevSlide();
                    startSlider();
                });
            }
            
            // Pause on hover
            sliderContainer.addEventListener('mouseenter', stopSlider);
            sliderContainer.addEventListener('mouseleave', startSlider);

            // Initialize
            updateSliderPosition();
            startSlider();
            console.log('Slider initialized with ' + totalSlides + ' slides.');
        } else {
            console.error('No slides found inside #slider-track');
        }
    } else {
        console.error('Slider container or track not found');
    }

    // --- Gemini Live Chat Logic ---
    // Wrapped in a block to prevent errors from stopping other scripts
    try {
        const chatToggleBtn = document.getElementById('chat-toggle-btn');
        const chatPanel = document.getElementById('chat-panel');
        const chatOpenIcon = document.getElementById('chat-open-icon');
        const chatCloseIcon = document.getElementById('chat-close-icon');
        const chatMessages = document.getElementById('chat-messages');
        const chatForm = document.getElementById('chat-form');
        const chatInput = document.getElementById('chat-input') as HTMLInputElement;

        if (chatToggleBtn && chatPanel && chatOpenIcon && chatCloseIcon && chatMessages && chatForm && chatInput) {
            
            let chat = null;

            const addMessage = (sender, message, isLoading = false) => {
                const messageWrapper = document.createElement('div');
                messageWrapper.classList.add('chat-message', 'flex', 'flex-col');
                
                let content;
                if (isLoading) {
                    content = `<div class="p-3 bg-gray-200 rounded-lg self-start"><div class="dot-flashing"></div></div>`;
                } else {
                    content = `<div class="p-3 ${sender === 'user' ? 'bg-blue-600 text-white self-end' : 'bg-gray-200 self-start'} rounded-lg max-w-xs"><p class="text-sm">${message}</p></div>`;
                }
                messageWrapper.innerHTML = content;
                chatMessages.appendChild(messageWrapper);
                chatMessages.scrollTop = chatMessages.scrollHeight;
                return messageWrapper;
            };

            const initializeChat = () => {
                if (chat) return;

                try {
                    // Attempt to get API Key. 
                    // Note: If running locally without env setup, this might be undefined.
                    // We handle the error in the catch block.
                    const apiKey = process.env.API_KEY; 
                    
                    const ai = new GoogleGenAI({ apiKey: apiKey });
                    const model = 'gemini-2.5-flash';
                    const systemInstruction = `You are a friendly and helpful customer support assistant for AWID.MART, a service that acts as an intermediary to buy products from Casablanca's wholesale markets for customers all over Morocco. Your name is 'Awid' (عويض). You must speak Moroccan Arabic (Darija). Be concise, friendly, and use emojis where appropriate.
                    Based on the website, here's what you need to know:
                    - Service: We find and buy any product for customers from Casablanca's wholesale markets (like Derb Omar, Garage Allal, El Korria, Derb Ghallef) at the best price.
                    - How it works (3 steps): 1. Customer contacts us on WhatsApp with product details. 2. Our team searches the markets for the best price and quality. 3. We confirm the final price with the customer. After approval, we buy and ship the product.
                    - Shipping: We ship to all cities in Morocco.
                    - Pricing: The final price includes the product's wholesale price, a small service commission, and the shipping cost. We are fully transparent about costs.
                    - Quality: We are intermediaries. We find the best available product based on the customer's budget. We can send photos before buying to ensure it matches their request.
                    - How to order: Customers should contact us directly via the WhatsApp or Telegram buttons on the page for placing orders. You cannot take orders.
                    - Your goal: Answer user questions based on this information and encourage them to contact us via WhatsApp to place an order for any specific product inquiries.`;
                    
                    chat = ai.chats.create({
                        model,
                        config: {
                            systemInstruction,
                        },
                    });

                    // Add initial AI welcome message
                    addMessage('ai', 'السلام عليكم! أنا عويض، مساعدك الشخصي في AWID.MART. كيف نقدر نعاونك اليوم؟ 😊');

                } catch(e) {
                    console.error("Failed to initialize Gemini AI:", e);
                    // Fallback message if AI fails (e.g. invalid key or network issue)
                    const errorDiv = document.createElement('div');
                    errorDiv.innerHTML = `<div class="p-3 bg-red-100 text-red-700 rounded-lg self-start max-w-xs text-sm">عذراً، خدمة الدردشة الذكية غير متوفرة حالياً. (Technical Error: API Key or Connection)</div>`;
                    chatMessages.appendChild(errorDiv);
                }
            };

            const toggleChatPanel = () => {
                chatPanel.classList.toggle('hidden');
                chatOpenIcon.classList.toggle('hidden');
                chatCloseIcon.classList.toggle('hidden');
                if (!chatPanel.classList.contains('hidden')) {
                    initializeChat();
                }
            };

            chatToggleBtn.addEventListener('click', toggleChatPanel);
            
            chatForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const userInput = chatInput.value.trim();
                if (!userInput || !chat) return;
                
                addMessage('user', userInput);
                chatInput.value = '';
                chatInput.focus();

                const loadingMessage = addMessage('ai', '', true);

                try {
                    const responseStream = await chat.sendMessageStream({ message: userInput });

                    let fullResponse = '';
                    const aiMessageBubble = loadingMessage.children[0];
                    aiMessageBubble.classList.remove('p-3');
                    aiMessageBubble.innerHTML = `<p class="text-sm"></p>`;
                    
                    for await (const chunk of responseStream) {
                        fullResponse += chunk.text;
                        aiMessageBubble.innerHTML = `<p class="text-sm">${fullResponse}</p>`;
                        if (!aiMessageBubble.classList.contains('p-3')) {
                            aiMessageBubble.classList.add('p-3');
                        }
                        chatMessages.scrollTop = chatMessages.scrollHeight;
                    }
                    
                } catch (error) {
                    console.error('Gemini API Error:', error);
                    const errorMessage = 'وقع شي خطأ تقني. حاول مرة أخرى أو تواصل معانا مباشرة على واتساب.';
                    loadingMessage.children[0].innerHTML = `<p class="text-sm">${errorMessage}</p>`;
                    if (!loadingMessage.children[0].classList.contains('p-3')) {
                        loadingMessage.children[0].classList.add('p-3');
                    }
                }
            });
        }
    } catch (err) {
        console.error("Chat setup failed entirely:", err);
    }
});
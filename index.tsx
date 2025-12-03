import { GoogleGenAI, Chat } from "@google/genai";

document.addEventListener('DOMContentLoaded', () => {

    // --- Image Slider Logic (Carousel) ---
    // This logic relies on the slider being in LTR mode (dir="ltr") inside the container
    // so that standard translateX(-X%) works predictably from left to right.
    const sliderContainer = document.getElementById('image-slider-container');
    const sliderTrack = document.getElementById('slider-track');
    
    if (sliderContainer && sliderTrack) {
        const slides = sliderTrack.querySelectorAll<HTMLElement>('.slider-item');
        const prevBtn = document.getElementById('prev-slide');
        const nextBtn = document.getElementById('next-slide');
        let currentSlide = 0;
        let slideInterval: any;
        const totalSlides = slides.length;

        if (totalSlides > 0) {
            function updateSliderPosition() {
                // In LTR mode:
                // Slide 0: translateX(0%)
                // Slide 1: translateX(-100%)
                // Slide 2: translateX(-200%)
                sliderTrack.style.transform = `translateX(-${currentSlide * 100}%)`; 
            }

            function nextSlide() {
                currentSlide = (currentSlide + 1) % totalSlides;
                updateSliderPosition();
            }
            
            function prevSlide() {
                currentSlide = (currentSlide - 1 + totalSlides) % totalSlides;
                updateSliderPosition();
            }

            function startSlider() {
                // Clear any existing interval first to prevent duplicates
                stopSlider();
                slideInterval = setInterval(nextSlide, 5000);
            }

            function stopSlider() {
                if (slideInterval) {
                    clearInterval(slideInterval);
                    slideInterval = null;
                }
            }
            
            // Event Listeners for Buttons
            if (nextBtn) {
                nextBtn.addEventListener('click', (e) => {
                    e.preventDefault(); // Prevent any default button behavior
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
        }
    }

    // --- Gemini Live Chat Logic ---
    const chatToggleBtn = document.getElementById('chat-toggle-btn');
    const chatPanel = document.getElementById('chat-panel');
    const chatOpenIcon = document.getElementById('chat-open-icon');
    const chatCloseIcon = document.getElementById('chat-close-icon');
    const chatMessages = document.getElementById('chat-messages');
    const chatForm = document.getElementById('chat-form');
    const chatInput = document.getElementById('chat-input') as HTMLInputElement;

    if (chatToggleBtn && chatPanel && chatOpenIcon && chatCloseIcon && chatMessages && chatForm && chatInput) {
        
        let chat: Chat;

        const toggleChatPanel = () => {
            chatPanel.classList.toggle('hidden');
            chatOpenIcon.classList.toggle('hidden');
            chatCloseIcon.classList.toggle('hidden');
            if (!chatPanel.classList.contains('hidden')) {
                initializeChat();
            }
        };

        chatToggleBtn.addEventListener('click', toggleChatPanel);
        
        const initializeChat = () => {
            if (chat) return;

            try {
                const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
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
                addMessage('ai', 'عذراً، خدمة الدردشة غير متوفرة حالياً. المرجو التواصل معنا عبر واتساب.');
            }
        };

        const addMessage = (sender: 'user' | 'ai', message: string, isLoading = false) => {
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
                    aiMessageBubble.innerHTML = `<p class="text-sm">${fullResponse}</p>`; // Use innerHTML to render markdown later if needed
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
});
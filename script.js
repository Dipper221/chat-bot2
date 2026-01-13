document.addEventListener('DOMContentLoaded', () => {
    const chatWindow = document.getElementById('chatWindow');
    const messageInput = document.getElementById('messageInput');
    const sendBtn = document.getElementById('sendBtn');

    // Состояние бота
    let state = {
        step: 'START', 
        userName: '',
        numbers: []
    };

    // Звуки (опционально, создаем аудио контекст, но без файлов, чисто визуально пока)
    
    // --- ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ---

    function getCurrentTime() {
        const now = new Date();
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        return `${hours}:${minutes}`;
    }

    // Эффект печатной машинки
    function typeWriter(element, text, speed = 25) {
        let i = 0;
        function type() {
            if (i < text.length) {
                element.textContent += text.charAt(i);
                chatWindow.scrollTop = chatWindow.scrollHeight; // Скролл за текстом
                i++;
                setTimeout(type, speed);
            }
        }
        type();
    }

    // --- UI ЛОГИКА ---

    messageInput.addEventListener('input', () => {
        const text = messageInput.value.trim();
        if (text.length > 0) {
            sendBtn.classList.add('active');
            sendBtn.disabled = false;
        } else {
            sendBtn.classList.remove('active');
            sendBtn.disabled = true;
        }
    });

    messageInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !sendBtn.disabled) {
            handleSendMessage();
        }
    });

    sendBtn.addEventListener('click', handleSendMessage);

    // Добавление сообщения
    function addMessage(text, sender, isTyping = false) {
        const msgDiv = document.createElement('div');
        msgDiv.classList.add('message', sender);
        if (isTyping) msgDiv.classList.add('typing'); // Для пульсации аватара
        
        // Аватар
        const avatarDiv = document.createElement('div');
        avatarDiv.classList.add('avatar');
        const imgSrc = sender === 'bot' ? 'bot_avatar.png' : 'user_avatar.png';
        avatarDiv.innerHTML = `<img src="${imgSrc}" alt="${sender}">`;

        // Контейнер для бабла и времени
        const bubbleContainer = document.createElement('div');
        bubbleContainer.classList.add('bubble-container');

        // Бабл
        const bubbleDiv = document.createElement('div');
        bubbleDiv.classList.add('bubble');
        
        if (isTyping) {
            bubbleDiv.id = 'typingBubble';
            bubbleDiv.innerHTML = `
                <div class="typing-indicator">
                    <div class="typing-dot"></div>
                    <div class="typing-dot"></div>
                    <div class="typing-dot"></div>
                </div>`;
        } else {
            // Если это пользователь, текст сразу. Если бот (но не typing), будет typewriter
            if (sender === 'user') {
                bubbleDiv.textContent = text;
            } else {
                // Пустой бабл для бота, текст напечатаем позже
                bubbleDiv.textContent = ''; 
            }
        }

        bubbleContainer.appendChild(bubbleDiv);

        // Время (добавляем только если это не индикатор печати)
        if (!isTyping) {
            const timeDiv = document.createElement('div');
            timeDiv.classList.add('time');
            timeDiv.textContent = getCurrentTime();
            bubbleContainer.appendChild(timeDiv);
        }

        msgDiv.appendChild(avatarDiv);
        msgDiv.appendChild(bubbleContainer);
        chatWindow.appendChild(msgDiv);
        
        chatWindow.scrollTop = chatWindow.scrollHeight;

        // Если это бот и не "печатает..." (то есть финальный текст), запускаем эффект печати
        if (sender === 'bot' && !isTyping) {
            typeWriter(bubbleDiv, text);
        }
    }

    function removeTyping() {
        const typingBubble = document.getElementById('typingBubble');
        if (typingBubble) {
            // Удаляем весь блок сообщения с анимацией
            const messageBlock = typingBubble.closest('.message');
            messageBlock.remove();
        }
    }

    function botReply(text) {
        // Блокируем ввод пока бот "думает"
        messageInput.disabled = true;
        messageInput.placeholder = "Бот печатает...";
        
        addMessage('', 'bot', true); // Показать анимацию точек
        
        // Рандомная задержка для реалистичности (от 1 до 2 сек)
        const delay = Math.floor(Math.random() * 1000) + 1000;

        setTimeout(() => {
            removeTyping(); // Удалить точки
            addMessage(text, 'bot'); // Начать печатать текст
            
            // Разблокировать ввод
            messageInput.disabled = false;
            messageInput.placeholder = "Напишите сообщение...";
            messageInput.focus();
        }, delay);
    }

    function handleSendMessage() {
        const text = messageInput.value.trim();
        if (!text) return;

        addMessage(text, 'user');
        messageInput.value = '';
        sendBtn.classList.remove('active');
        sendBtn.disabled = true;

        processCommand(text);
    }

    // --- ЛОГИКА БОТА ---

    function processCommand(text) {
        const lowerText = text.toLowerCase().trim();

        if (lowerText === '/stop') {
            state.step = 'START';
            state.userName = '';
            state.numbers = [];
            botReply('Всего доброго! Если захочешь поболтать, пиши /start 👋');
            return;
        }

        if (lowerText === '/start') {
            state.step = 'NAME';
            botReply('Привет! 🤖 Меня зовут Чат-бот. А как зовут тебя?');
            return;
        }

        switch (state.step) {
            case 'START':
                botReply('Чтобы начать общение, введите команду /start');
                break;

            case 'NAME':
                if (lowerText.startsWith('/name:')) {
                    const namePart = text.substring(6).trim(); 
                    if (namePart) {
                        state.userName = namePart;
                        state.step = 'NUMBERS';
                        botReply(`Рад знакомству, ${state.userName}! 🎉 Я умею считать. Введи числа в формате: /number: 10, 5`);
                    } else {
                        botReply('Хм, не могу распознать имя. Попробуй так: /name: Алекс');
                    }
                } else {
                    botReply('Я жду твое имя 🧐 Введи команду: /name: Имя');
                }
                break;

            case 'NUMBERS':
                if (lowerText.startsWith('/number:')) {
                    const numsStr = lowerText.substring(8).trim();
                    const parts = numsStr.split(',').map(n => parseFloat(n.trim()));
                    
                    if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
                        state.numbers = parts;
                        state.step = 'ACTION';
                        botReply(`Принято: ${parts[0]} и ${parts[1]}. Что с ними сделать? (+, -, *, /)`);
                    } else {
                        botReply('Нужно ровно два числа через запятую. Пример: /number: 20, 4');
                    }
                } else {
                    botReply('Я не понимаю... Введи числа командой: /number: x, y');
                }
                break;

            case 'ACTION':
                if (['+', '-', '*', '/'].includes(text)) {
                    const [n1, n2] = state.numbers;
                    let res;
                    
                    if (text === '+') res = n1 + n2;
                    if (text === '-') res = n1 - n2;
                    if (text === '*') res = n1 * n2;
                    if (text === '/') res = n2 === 0 ? 'Ошибка (деление на 0) 😱' : (n1 / n2).toFixed(2);

                    botReply(`Готово! Результат: ${res} ✨`);
                    
                    setTimeout(() => {
                        botReply('Можем повторить! Введи новые числа (/number: ...) или напиши /stop');
                        state.step = 'NUMBERS';
                    }, 3000); // Чуть большая задержка перед следующим предложением
                } else {
                    botReply('Я знаю только математику: +, -, *, / 🧮');
                }
                break;
                
            default:
                botReply('Моя твоя не понимать 🤖 Введи корректную команду!');
        }
    }
    
    // Приветствие при загрузке (опционально, можно убрать если нужно строго следовать ТЗ про пустое поле)
    // setTimeout(() => botReply('Привет! Введи /start для начала.'), 500);
});
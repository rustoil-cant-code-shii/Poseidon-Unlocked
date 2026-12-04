(() => {
    const LANGUAGES = [
        ["en", "English"],
        ["es", "Español"],
        ["fr", "Français"],
        ["de", "Deutsch"],
        ["pt", "Português"],
        ["ar", "العربية"],
        ["bn", "বাংলা"],
        ["pl", "Polski"],
        ["ru", "Русский"]
    ];

    // Keys are the English text used in the interface.
    const DICT = {
        es: {
            "WORKSPACE": "ESPACIO DE TRABAJO",
            "Dashboard": "Panel",
            "Browser": "Navegador",
            "Games": "Juegos",
            "Bookmarks": "Marcadores",
            "PREFERENCES": "PREFERENCIAS",
            "Settings": "Ajustes",
            "POSEIDON ONLINE": "POSEIDON EN LÍNEA",
            "Sign in": "Iniciar sesión",
            "Create account": "Crear cuenta",
            "Checking server": "Comprobando servidor",
            "Online": "En línea",
            "Offline": "Sin conexión",
            "YOUR WEB WORKSPACE": "TU ESPACIO WEB",
            "Explore": "Explora",
            "with Poseidon.": "con Poseidon.",
            "Go →": "Ir →",
            "Go": "Ir",
            "Most visited": "Más visitados",
            "Your top sites, based on your browsing.": "Tus sitios principales, según tu navegación.",
            "Games library": "Biblioteca de juegos",
            "COMING SOON": "PRÓXIMAMENTE",
            "View all →": "Ver todo →",
            "WEB EXPERIENCE": "EXPERIENCIA WEB",
            "Browse the web right inside Poseidon.": "Navega por la web dentro de Poseidon.",
            "Welcome to Poseidon Browser.": "Te damos la bienvenida a Poseidon Browser.",
            "Type a website address or a search term above to get started.": "Escribe una dirección web o un término de búsqueda arriba para empezar.",
            "Back": "Atrás",
            "Forward": "Adelante",
            "Refresh": "Actualizar",
            "Home": "Inicio",
            "Bookmark this page": "Guardar esta página",
            "History": "Historial",
            "Fullscreen": "Pantalla completa",
            "Search the web or enter a website...": "Busca en la web o escribe un sitio...",
            "Search or enter a website address...": "Busca o escribe una dirección web...",
            "+ Add bookmark": "+ Añadir marcador",
            "CUSTOMIZATION": "PERSONALIZACIÓN",
            "Appearance": "Apariencia",
            "Pick a theme for Poseidon.": "Elige un tema para Poseidon.",
            "Tab cloaking": "Disfraz de pestaña",
            "Privacy": "Privacidad",
            "Data": "Datos",
            "Language": "Idioma"
        },
        fr: {
            "WORKSPACE": "ESPACE DE TRAVAIL",
            "Dashboard": "Tableau de bord",
            "Browser": "Navigateur",
            "Games": "Jeux",
            "Bookmarks": "Favoris",
            "PREFERENCES": "PRÉFÉRENCES",
            "Settings": "Paramètres",
            "POSEIDON ONLINE": "POSEIDON EN LIGNE",
            "Sign in": "Se connecter",
            "Create account": "Créer un compte",
            "Checking server": "Vérification du serveur",
            "Online": "En ligne",
            "Offline": "Hors ligne",
            "YOUR WEB WORKSPACE": "VOTRE ESPACE WEB",
            "Explore": "Explorez",
            "with Poseidon.": "avec Poseidon.",
            "Go →": "Aller →",
            "Go": "Aller",
            "Most visited": "Les plus visités",
            "Your top sites, based on your browsing.": "Vos sites favoris, selon votre navigation.",
            "Games library": "Bibliothèque de jeux",
            "COMING SOON": "BIENTÔT DISPONIBLE",
            "View all →": "Tout voir →",
            "WEB EXPERIENCE": "EXPÉRIENCE WEB",
            "Browse the web right inside Poseidon.": "Naviguez sur le web directement dans Poseidon.",
            "Welcome to Poseidon Browser.": "Bienvenue dans Poseidon Browser.",
            "Type a website address or a search term above to get started.": "Saisissez une adresse web ou une recherche ci-dessus pour commencer.",
            "Back": "Retour",
            "Forward": "Suivant",
            "Refresh": "Actualiser",
            "Home": "Accueil",
            "Bookmark this page": "Ajouter cette page aux favoris",
            "History": "Historique",
            "Fullscreen": "Plein écran",
            "Search the web or enter a website...": "Recherchez sur le web ou saisissez un site...",
            "Search or enter a website address...": "Recherchez ou saisissez une adresse web...",
            "+ Add bookmark": "+ Ajouter un favori",
            "CUSTOMIZATION": "PERSONNALISATION",
            "Appearance": "Apparence",
            "Pick a theme for Poseidon.": "Choisissez un thème pour Poseidon.",
            "Tab cloaking": "Camouflage d'onglet",
            "Privacy": "Confidentialité",
            "Data": "Données",
            "Language": "Langue"
        },
        de: {
            "WORKSPACE": "ARBEITSBEREICH",
            "Dashboard": "Übersicht",
            "Browser": "Browser",
            "Games": "Spiele",
            "Bookmarks": "Lesezeichen",
            "PREFERENCES": "VOREINSTELLUNGEN",
            "Settings": "Einstellungen",
            "POSEIDON ONLINE": "POSEIDON ONLINE",
            "Sign in": "Anmelden",
            "Create account": "Konto erstellen",
            "Checking server": "Server wird geprüft",
            "Online": "Online",
            "Offline": "Offline",
            "YOUR WEB WORKSPACE": "DEIN WEB-ARBEITSBEREICH",
            "Explore": "Entdecke",
            "with Poseidon.": "mit Poseidon.",
            "Go →": "Los →",
            "Go": "Los",
            "Most visited": "Am häufigsten besucht",
            "Your top sites, based on your browsing.": "Deine Top-Seiten, basierend auf deinem Surfverhalten.",
            "Games library": "Spielebibliothek",
            "COMING SOON": "BALD VERFÜGBAR",
            "View all →": "Alle ansehen →",
            "WEB EXPERIENCE": "WEB-ERLEBNIS",
            "Browse the web right inside Poseidon.": "Surfe im Web direkt in Poseidon.",
            "Welcome to Poseidon Browser.": "Willkommen bei Poseidon Browser.",
            "Type a website address or a search term above to get started.": "Gib oben eine Webadresse oder einen Suchbegriff ein, um zu starten.",
            "Back": "Zurück",
            "Forward": "Vor",
            "Refresh": "Neu laden",
            "Home": "Startseite",
            "Bookmark this page": "Seite als Lesezeichen speichern",
            "History": "Verlauf",
            "Fullscreen": "Vollbild",
            "Search the web or enter a website...": "Im Web suchen oder Website eingeben...",
            "Search or enter a website address...": "Suchen oder Webadresse eingeben...",
            "+ Add bookmark": "+ Lesezeichen hinzufügen",
            "CUSTOMIZATION": "ANPASSUNG",
            "Appearance": "Darstellung",
            "Pick a theme for Poseidon.": "Wähle ein Design für Poseidon.",
            "Tab cloaking": "Tab-Tarnung",
            "Privacy": "Datenschutz",
            "Data": "Daten",
            "Language": "Sprache"
        },
        pt: {
            "WORKSPACE": "ÁREA DE TRABALHO",
            "Dashboard": "Painel",
            "Browser": "Navegador",
            "Games": "Jogos",
            "Bookmarks": "Favoritos",
            "PREFERENCES": "PREFERÊNCIAS",
            "Settings": "Configurações",
            "POSEIDON ONLINE": "POSEIDON ONLINE",
            "Sign in": "Entrar",
            "Create account": "Criar conta",
            "Checking server": "Verificando servidor",
            "Online": "Online",
            "Offline": "Offline",
            "YOUR WEB WORKSPACE": "SEU ESPAÇO NA WEB",
            "Explore": "Explore",
            "with Poseidon.": "com o Poseidon.",
            "Go →": "Ir →",
            "Go": "Ir",
            "Most visited": "Mais visitados",
            "Your top sites, based on your browsing.": "Seus sites principais, com base na sua navegação.",
            "Games library": "Biblioteca de jogos",
            "COMING SOON": "EM BREVE",
            "View all →": "Ver tudo →",
            "WEB EXPERIENCE": "EXPERIÊNCIA WEB",
            "Browse the web right inside Poseidon.": "Navegue na web dentro do Poseidon.",
            "Welcome to Poseidon Browser.": "Bem-vindo ao Poseidon Browser.",
            "Type a website address or a search term above to get started.": "Digite um endereço ou termo de busca acima para começar.",
            "Back": "Voltar",
            "Forward": "Avançar",
            "Refresh": "Atualizar",
            "Home": "Início",
            "Bookmark this page": "Salvar esta página",
            "History": "Histórico",
            "Fullscreen": "Tela cheia",
            "Search the web or enter a website...": "Pesquise na web ou digite um site...",
            "Search or enter a website address...": "Pesquise ou digite um endereço...",
            "+ Add bookmark": "+ Adicionar favorito",
            "CUSTOMIZATION": "PERSONALIZAÇÃO",
            "Appearance": "Aparência",
            "Pick a theme for Poseidon.": "Escolha um tema para o Poseidon.",
            "Tab cloaking": "Disfarce de aba",
            "Privacy": "Privacidade",
            "Data": "Dados",
            "Language": "Idioma"
        },
        ar: {
            "WORKSPACE": "مساحة العمل",
            "Dashboard": "لوحة التحكم",
            "Browser": "المتصفح",
            "Games": "الألعاب",
            "Bookmarks": "العلامات المرجعية",
            "PREFERENCES": "التفضيلات",
            "Settings": "الإعدادات",
            "POSEIDON ONLINE": "بوسيدون متصل",
            "Sign in": "تسجيل الدخول",
            "Create account": "إنشاء حساب",
            "Checking server": "جارٍ فحص الخادم",
            "Online": "متصل",
            "Offline": "غير متصل",
            "YOUR WEB WORKSPACE": "مساحتك على الويب",
            "Explore": "استكشف",
            "with Poseidon.": "مع بوسيدون.",
            "Go →": "اذهب ←",
            "Go": "اذهب",
            "Most visited": "الأكثر زيارة",
            "Your top sites, based on your browsing.": "مواقعك الأكثر زيارة بناءً على تصفحك.",
            "Games library": "مكتبة الألعاب",
            "COMING SOON": "قريبًا",
            "View all →": "عرض الكل ←",
            "WEB EXPERIENCE": "تجربة الويب",
            "Browse the web right inside Poseidon.": "تصفّح الويب مباشرة داخل بوسيدون.",
            "Welcome to Poseidon Browser.": "مرحبًا بك في متصفح بوسيدون.",
            "Type a website address or a search term above to get started.": "اكتب عنوان موقع أو كلمة بحث في الأعلى للبدء.",
            "Back": "رجوع",
            "Forward": "للأمام",
            "Refresh": "تحديث",
            "Home": "الرئيسية",
            "Bookmark this page": "إضافة هذه الصفحة إلى العلامات",
            "History": "السجل",
            "Fullscreen": "ملء الشاشة",
            "Search the web or enter a website...": "ابحث في الويب أو أدخل موقعًا...",
            "Search or enter a website address...": "ابحث أو أدخل عنوان موقع...",
            "+ Add bookmark": "+ إضافة علامة",
            "CUSTOMIZATION": "التخصيص",
            "Appearance": "المظهر",
            "Pick a theme for Poseidon.": "اختر سمة لبوسيدون.",
            "Tab cloaking": "تمويه علامة التبويب",
            "Privacy": "الخصوصية",
            "Data": "البيانات",
            "Language": "اللغة"
        },
        bn: {
            "WORKSPACE": "ওয়ার্কস্পেস",
            "Dashboard": "ড্যাশবোর্ড",
            "Browser": "ব্রাউজার",
            "Games": "গেমস",
            "Bookmarks": "বুকমার্ক",
            "PREFERENCES": "পছন্দসমূহ",
            "Settings": "সেটিংস",
            "POSEIDON ONLINE": "পসাইডন অনলাইন",
            "Sign in": "সাইন ইন",
            "Create account": "অ্যাকাউন্ট তৈরি করুন",
            "Checking server": "সার্ভার পরীক্ষা করা হচ্ছে",
            "Online": "অনলাইন",
            "Offline": "অফলাইন",
            "YOUR WEB WORKSPACE": "আপনার ওয়েব ওয়ার্কস্পেস",
            "Explore": "ঘুরে দেখুন",
            "with Poseidon.": "পসাইডনের সাথে।",
            "Go →": "যান →",
            "Go": "যান",
            "Most visited": "সবচেয়ে বেশি দেখা",
            "Your top sites, based on your browsing.": "আপনার ব্রাউজিং অনুযায়ী সবচেয়ে বেশি দেখা সাইট।",
            "Games library": "গেম লাইব্রেরি",
            "COMING SOON": "শীঘ্রই আসছে",
            "View all →": "সব দেখুন →",
            "WEB EXPERIENCE": "ওয়েব অভিজ্ঞতা",
            "Browse the web right inside Poseidon.": "পসাইডনের ভেতরেই ওয়েব ব্রাউজ করুন।",
            "Welcome to Poseidon Browser.": "পসাইডন ব্রাউজারে স্বাগতম।",
            "Type a website address or a search term above to get started.": "শুরু করতে উপরে একটি ওয়েবসাইটের ঠিকানা বা সার্চ লিখুন।",
            "Back": "পিছনে",
            "Forward": "সামনে",
            "Refresh": "রিফ্রেশ",
            "Home": "হোম",
            "Bookmark this page": "এই পেজ বুকমার্ক করুন",
            "History": "ইতিহাস",
            "Fullscreen": "ফুলস্ক্রিন",
            "Search the web or enter a website...": "ওয়েবে সার্চ করুন বা ওয়েবসাইট লিখুন...",
            "Search or enter a website address...": "সার্চ করুন বা ওয়েবসাইটের ঠিকানা লিখুন...",
            "+ Add bookmark": "+ বুকমার্ক যোগ করুন",
            "CUSTOMIZATION": "কাস্টমাইজেশন",
            "Appearance": "চেহারা",
            "Pick a theme for Poseidon.": "পসাইডনের জন্য একটি থিম বেছে নিন।",
            "Tab cloaking": "ট্যাব ছদ্মবেশ",
            "Privacy": "গোপনীয়তা",
            "Data": "ডেটা",
            "Language": "ভাষা"
        },
        pl: {
            "WORKSPACE": "PRZESTRZEŃ ROBOCZA",
            "Dashboard": "Pulpit",
            "Browser": "Przeglądarka",
            "Games": "Gry",
            "Bookmarks": "Zakładki",
            "PREFERENCES": "PREFERENCJE",
            "Settings": "Ustawienia",
            "POSEIDON ONLINE": "POSEIDON ONLINE",
            "Sign in": "Zaloguj się",
            "Create account": "Utwórz konto",
            "Checking server": "Sprawdzanie serwera",
            "Online": "Online",
            "Offline": "Offline",
            "YOUR WEB WORKSPACE": "TWOJA PRZESTRZEŃ W SIECI",
            "Explore": "Odkrywaj",
            "with Poseidon.": "z Poseidonem.",
            "Go →": "Idź →",
            "Go": "Idź",
            "Most visited": "Najczęściej odwiedzane",
            "Your top sites, based on your browsing.": "Twoje ulubione strony na podstawie przeglądania.",
            "Games library": "Biblioteka gier",
            "COMING SOON": "WKRÓTCE",
            "View all →": "Zobacz wszystko →",
            "WEB EXPERIENCE": "PRZEGLĄDANIE SIECI",
            "Browse the web right inside Poseidon.": "Przeglądaj sieć bezpośrednio w Poseidonie.",
            "Welcome to Poseidon Browser.": "Witaj w przeglądarce Poseidon.",
            "Type a website address or a search term above to get started.": "Wpisz powyżej adres strony lub wyszukiwaną frazę, aby zacząć.",
            "Back": "Wstecz",
            "Forward": "Dalej",
            "Refresh": "Odśwież",
            "Home": "Strona główna",
            "Bookmark this page": "Dodaj stronę do zakładek",
            "History": "Historia",
            "Fullscreen": "Pełny ekran",
            "Search the web or enter a website...": "Szukaj w sieci lub wpisz adres strony...",
            "Search or enter a website address...": "Szukaj lub wpisz adres strony...",
            "+ Add bookmark": "+ Dodaj zakładkę",
            "CUSTOMIZATION": "PERSONALIZACJA",
            "Appearance": "Wygląd",
            "Pick a theme for Poseidon.": "Wybierz motyw dla Poseidona.",
            "Tab cloaking": "Kamuflaż karty",
            "Privacy": "Prywatność",
            "Data": "Dane",
            "Language": "Język"
        },
        ru: {
            "WORKSPACE": "РАБОЧЕЕ ПРОСТРАНСТВО",
            "Dashboard": "Главная",
            "Browser": "Браузер",
            "Games": "Игры",
            "Bookmarks": "Закладки",
            "PREFERENCES": "НАСТРОЙКИ",
            "Settings": "Настройки",
            "POSEIDON ONLINE": "POSEIDON ОНЛАЙН",
            "Sign in": "Войти",
            "Create account": "Создать аккаунт",
            "Checking server": "Проверка сервера",
            "Online": "Онлайн",
            "Offline": "Офлайн",
            "YOUR WEB WORKSPACE": "ВАШЕ ВЕБ-ПРОСТРАНСТВО",
            "Explore": "Исследуйте",
            "with Poseidon.": "с Poseidon.",
            "Go →": "Перейти →",
            "Go": "Перейти",
            "Most visited": "Часто посещаемые",
            "Your top sites, based on your browsing.": "Ваши любимые сайты по истории просмотров.",
            "Games library": "Библиотека игр",
            "COMING SOON": "СКОРО",
            "View all →": "Смотреть все →",
            "WEB EXPERIENCE": "ВЕБ-СЕРФИНГ",
            "Browse the web right inside Poseidon.": "Просматривайте сайты прямо в Poseidon.",
            "Welcome to Poseidon Browser.": "Добро пожаловать в Poseidon Browser.",
            "Type a website address or a search term above to get started.": "Введите адрес сайта или запрос выше, чтобы начать.",
            "Back": "Назад",
            "Forward": "Вперёд",
            "Refresh": "Обновить",
            "Home": "Домой",
            "Bookmark this page": "Добавить страницу в закладки",
            "History": "История",
            "Fullscreen": "Полный экран",
            "Search the web or enter a website...": "Поиск в интернете или адрес сайта...",
            "Search or enter a website address...": "Поиск или адрес сайта...",
            "+ Add bookmark": "+ Добавить закладку",
            "CUSTOMIZATION": "ПЕРСОНАЛИЗАЦИЯ",
            "Appearance": "Внешний вид",
            "Pick a theme for Poseidon.": "Выберите тему для Poseidon.",
            "Tab cloaking": "Маскировка вкладки",
            "Privacy": "Конфиденциальность",
            "Data": "Данные",
            "Language": "Язык"
        }
    };

    const ATTRIBUTES = ["placeholder", "title", "aria-label"];
    const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "TEXTAREA", "TITLE"]);

    function savedLanguage() {
        try {
            const value = window.poseidonSettings?.get("language", "en");

            return LANGUAGES.some(([code]) => code === value) ? value : "en";
        } catch {
            return "en";
        }
    }

    const language = savedLanguage();
    const dict = DICT[language] || null;

    // Set direction and language right away so the page doesn't flip later
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";

    // ------------------------------------------
    // Translating the page
    // ------------------------------------------

    function translateTextNode(node) {
        const original = node.nodeValue;
        const trimmed = original.trim();

        if (!trimmed) return;

        const translated = dict[trimmed];

        if (translated && translated !== trimmed) {
            node.nodeValue = original.replace(trimmed, () => translated);
        }
    }

    function translateAttributes(element) {
        ATTRIBUTES.forEach(attribute => {
            const value = element.getAttribute(attribute);

            if (!value) return;

            const translated = dict[value.trim()];

            if (translated && translated !== value) {
                element.setAttribute(attribute, translated);
            }
        });
    }

    function translateTree(root) {
        if (!root) return;

        if (root.nodeType === Node.TEXT_NODE) {
            if (!SKIP_TAGS.has(root.parentNode?.tagName)) {
                translateTextNode(root);
            }

            return;
        }

        if (root.nodeType !== Node.ELEMENT_NODE) return;

        if (SKIP_TAGS.has(root.tagName)) return;

        translateAttributes(root);

        root.querySelectorAll("[placeholder], [title], [aria-label]").forEach(
            translateAttributes
        );

        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);

        let node = walker.nextNode();

        while (node) {
            if (!SKIP_TAGS.has(node.parentNode?.tagName)) {
                translateTextNode(node);
            }

            node = walker.nextNode();
        }
    }

    function startTranslating() {
        translateTree(document.body);

        const observer = new MutationObserver(records => {
            records.forEach(record => {
                if (record.type === "childList") {
                    record.addedNodes.forEach(translateTree);
                } else if (record.type === "characterData") {
                    if (!SKIP_TAGS.has(record.target.parentNode?.tagName)) {
                        translateTextNode(record.target);
                    }
                } else if (record.type === "attributes") {
                    translateAttributes(record.target);
                }
            });
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true,
            characterData: true,
            attributes: true,
            attributeFilter: ATTRIBUTES
        });
    }

    // ------------------------------------------
    // Language card in Settings
    // ------------------------------------------

    function buildLanguageCard() {
        const settingsPage = document.getElementById("settings");

        if (!settingsPage) return;

        const card = document.createElement("div");

        card.className = "settings-card";
        card.id = "language-settings";

        const title = document.createElement("h3");

        title.textContent = "Language";

        const select = document.createElement("select");

        select.className = "setting-select";
        select.style.marginTop = "12px";

        LANGUAGES.forEach(([code, label]) => {
            const option = document.createElement("option");

            option.value = code;
            option.textContent = label;

            select.appendChild(option);
        });

        select.value = language;

        select.addEventListener("change", () => {
            window.poseidonSettings?.set("language", select.value);
            location.reload();
        });

        card.append(title, select);

        const appearance = document.getElementById("appearance-settings");
        const heading = settingsPage.querySelector(".page-heading");

        if (appearance) {
            appearance.after(card);
        } else if (heading) {
            heading.after(card);
        } else {
            settingsPage.prepend(card);
        }
    }

    function init() {
        buildLanguageCard();

        if (dict) {
            startTranslating();
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();

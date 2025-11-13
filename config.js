// ⚙️ إعدادات النظام المخصصة

const CONFIG = {
    mikrotik: {
        ip: "213.244.94.117",
        username: "admin",
        password: "102030",
        interface: "OUT",
        port: 8728
    },

    network: {
        name: "ORANGE",
        portal_url: "http://213.244.94.117:8080/",
        session_time: 8 * 3600
    },

    test_cards: [
        { cardNumber: '2269727192', pinCode: '455427' },
        { cardNumber: 'admin', pinCode: '12345' },
        { cardNumber: '1234567890', pinCode: '123456' },
        { cardNumber: '9876543210', pinCode: '654321' }
    ]
};

console.log('✅ النظام مهيأ لـ:', CONFIG.network.name);

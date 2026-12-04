// Bấm biểu tượng tiện ích hoặc nút trong bảng nổi → mở bộ công cụ đầy đủ trong tab mới.
const open = () => chrome.tabs.create({ url: chrome.runtime.getURL('index.html') });
chrome.action.onClicked.addListener(open);
chrome.runtime.onMessage.addListener((msg) => { if (msg && msg.type === 'open-app') open(); });

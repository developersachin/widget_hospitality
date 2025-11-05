/**
 * AI Widget for Hospitality Platform
 * Version: 3.0.0 - Enhanced Premium UI Edition
 */

(function () {
  "use strict";

  // Widget configuration
  const CONFIG = {
    apiEndpoint:
      "https://yfnwak0sng.execute-api.us-east-1.amazonaws.com/webhook/chat",
    configEndpoint:
      "https://yfnwak0sng.execute-api.us-east-1.amazonaws.com/webhook/widget-config",
    pollingInterval: 2000,
    maxPollingAttempts: 30,
  };

  // Widget state
  let state = {
    apiKey: null,
    clientId: null,
    sessionId: null,
    config: null,
    isOpen: false,
    isMinimized: true,
    messages: [],
    cart: [],
    isLoading: false,
    currentTaskId: null,
    pollingTimer: null,
    isAtBottom: true,
    lastMessageTime: null,
  };

  class AIWidget {
    constructor() {
      this.container = null;
      this.messageContainer = null;
      this.inputField = null;
    }

    async init(options) {
      console.log("🔵 Widget initializing...");
      state.apiKey = options.apiKey;

      await this.fetchConfig();

      state.clientId = state.config.client_id;
      console.log("🔵 Client ID:", state.clientId);

      if (options.primaryColor)
        state.config.primary_color = options.primaryColor;
      if (options.welcomeMessage)
        state.config.welcome_message = options.welcomeMessage;
      if (options.position) state.config.widget_position = options.position;

      this.render();
      this.loadSession();
      this.loadCart();

      console.log("✅ AI Widget initialized");
      console.log(
        "🔵 Current session:",
        state.sessionId || "none (will create new)"
      );
    }

    async fetchConfig() {
      try {
        const response = await fetch(
          `${CONFIG.configEndpoint}?api_key=${state.apiKey}`
        );
        const data = await response.json();

        if (data.error) {
          console.error("❌ Config fetch failed:", data.error);
          state.config = this.getDefaultConfig();
        } else {
          state.config = Array.isArray(data) ? data[0] : data;
          console.log("✅ Config loaded:", state.config);
        }
      } catch (error) {
        console.error("❌ Config fetch error:", error);
        state.config = this.getDefaultConfig();
      }
    }

    getDefaultConfig() {
      return {
        client_id: state.clientId,
        domain: window.location.hostname,
        brand_name: "AI Assistant",
        logo_url: null,
        primary_color: "#2563eb",
        secondary_color: "#1e293b",
        enabled_services: ["hotel", "restaurant"],
        has_partners: true,
        widget_position: "bottom-right",
        welcome_message: "Hi! How can I help you today?",
      };
    }

    render() {
      this.container = document.createElement("div");
      this.container.id = "ai-widget-container";
      this.container.className = `ai-widget ${state.config.widget_position} ${
        state.isMinimized ? "minimized" : ""
      }`;

      this.container.innerHTML = `
        <button class="ai-widget-button" id="ai-widget-button" aria-label="Open AI Assistant Chat">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
          </svg>
          <span class="ai-widget-badge" id="ai-widget-badge" style="display: none;" aria-live="polite">0</span>
        </button>

        <div class="ai-widget-window" id="ai-widget-window">
          <div class="ai-widget-header">
            <div class="ai-widget-header-left">
              <svg class="ai-widget-logo" width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect width="40" height="40" rx="12" fill="white" fill-opacity="0.2"/>
                <path d="M20 10L28 15V25L20 30L12 25V15L20 10Z" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <circle cx="20" cy="20" r="3" fill="white"/>
              </svg>
              <div class="ai-widget-header-content">
                <div class="ai-widget-title">${state.config.brand_name}</div>
                <div class="ai-widget-subtitle">AI Assistant • Online</div>
              </div>
            </div>
            <div class="ai-widget-header-right">
              <button class="ai-widget-cart-btn" id="ai-widget-cart-btn" title="View Cart">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="9" cy="21" r="1"></circle>
                  <circle cx="20" cy="21" r="1"></circle>
                  <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                </svg>
                <span class="ai-widget-cart-count" id="ai-widget-cart-count">0</span>
              </button>
              <button class="ai-widget-minimize-btn" id="ai-widget-minimize-btn" title="Minimize">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                </svg>
              </button>
              <button class="ai-widget-close-btn" id="ai-widget-close-btn" title="Close">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
          </div>

          <div class="ai-widget-messages" id="ai-widget-messages">
            <div class="ai-widget-welcome">
              <p>${state.config.welcome_message}</p>
            </div>
            <button class="ai-widget-scroll-bottom" id="ai-widget-scroll-bottom" aria-label="Scroll to bottom">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="6 9 12 15 18 9"></polyline>
              </svg>
            </button>
          </div>

          <div class="ai-widget-input-container">
            <div class="ai-widget-input-wrapper">
              <textarea class="ai-widget-input" id="ai-widget-input" placeholder="Type your message... (Shift+Enter for new line)" rows="1" autocomplete="off" aria-label="Message input"></textarea>
              <div class="ai-widget-input-actions">
                <button class="ai-widget-voice-btn" id="ai-widget-voice-btn" title="Voice input" aria-label="Voice input (coming soon)">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                    <line x1="12" y1="19" x2="12" y2="23"></line>
                    <line x1="8" y1="23" x2="16" y2="23"></line>
                  </svg>
                </button>
                <button class="ai-widget-send-btn" id="ai-widget-send-btn" aria-label="Send message">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <line x1="22" y1="2" x2="11" y2="13"></line>
                    <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                  </svg>
                </button>
              </div>
            </div>
            <div class="ai-widget-input-hint">
              <span>Press <kbd>Enter</kbd> to send • <kbd>Shift+Enter</kbd> for new line</span>
            </div>
          </div>

          <div class="ai-widget-footer">
            <span>Powered by AI Assistant</span>
          </div>
        </div>

        <div class="ai-widget-cart-modal" id="ai-widget-cart-modal" style="display: none;">
          <div class="ai-widget-cart-content">
            <div class="ai-widget-cart-header">
              <h3>Your Cart</h3>
              <button class="ai-widget-cart-close" id="ai-widget-cart-close">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            <div class="ai-widget-cart-items" id="ai-widget-cart-items"></div>
            <div class="ai-widget-cart-footer">
              <div class="ai-widget-cart-total">
                <span>Total:</span>
                <span id="ai-widget-cart-total">$0</span>
              </div>
              <button class="ai-widget-checkout-btn" id="ai-widget-checkout-btn" disabled>
                Payment Coming Soon
              </button>
            </div>
          </div>
        </div>
      `;

      document.body.appendChild(this.container);

      this.applyTheme();
      this.attachEventListeners();

      this.messageContainer = document.getElementById("ai-widget-messages");
      this.inputField = document.getElementById("ai-widget-input");
    }

    applyTheme() {
      this.container.style.setProperty(
        "--primary-color",
        state.config.primary_color
      );
      this.container.style.setProperty(
        "--secondary-color",
        state.config.secondary_color
      );
    }

    attachEventListeners() {
      setTimeout(() => {
        const button = document.getElementById("ai-widget-button");
        const minimizeBtn = document.getElementById("ai-widget-minimize-btn");
        const closeBtn = document.getElementById("ai-widget-close-btn");
        const sendBtn = document.getElementById("ai-widget-send-btn");
        const input = document.getElementById("ai-widget-input");
        const cartBtn = document.getElementById("ai-widget-cart-btn");
        const cartClose = document.getElementById("ai-widget-cart-close");
        const voiceBtn = document.getElementById("ai-widget-voice-btn");
        const scrollBottomBtn = document.getElementById("ai-widget-scroll-bottom");

        if (!button || !minimizeBtn || !closeBtn || !sendBtn || !input) {
          console.error("❌ Widget elements not found, retrying...");
          setTimeout(() => this.attachEventListeners(), 100);
          return;
        }

        // Add ripple effect to main button
        button.addEventListener("click", (e) => {
          this.createRipple(e, button);
          this.toggleWidget();
        });

        minimizeBtn.addEventListener("click", () => this.toggleWidget());
        closeBtn.addEventListener("click", () => this.toggleWidget());
        sendBtn.addEventListener("click", () => this.sendMessage());

        // Auto-resize textarea
        input.addEventListener("input", () => this.autoResizeTextarea());

        // Handle Enter key (send) and Shift+Enter (new line)
        input.addEventListener("keydown", (e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            this.sendMessage();
          }
        });

        if (cartBtn) cartBtn.addEventListener("click", () => this.toggleCart());
        if (cartClose)
          cartClose.addEventListener("click", () => this.toggleCart());

        // Scroll to bottom button
        if (scrollBottomBtn) {
          scrollBottomBtn.addEventListener("click", () => {
            this.scrollToBottom(true);
          });
        }

        // Monitor scroll position
        this.messageContainer = document.getElementById("ai-widget-messages");
        if (this.messageContainer) {
          this.messageContainer.addEventListener("scroll", () => {
            this.handleScroll();
          });
        }

        // Voice button with recording animation
        if (voiceBtn) {
          voiceBtn.addEventListener("click", () => {
            if (voiceBtn.classList.contains("recording")) {
              voiceBtn.classList.remove("recording");
              this.addMessage("system", "Voice recording stopped");
            } else {
              voiceBtn.classList.add("recording");
              this.addMessage("system", "🎤 Voice input coming soon!");
              setTimeout(() => voiceBtn.classList.remove("recording"), 2000);
            }
          });
        }

        console.log("✅ Event listeners attached");
      }, 0);
    }

    autoResizeTextarea() {
      const textarea = this.inputField;
      if (!textarea) return;

      textarea.style.height = "auto";
      const newHeight = Math.min(textarea.scrollHeight, 120);
      textarea.style.height = newHeight + "px";
    }

    createRipple(event, element) {
      const ripple = document.createElement("span");
      ripple.classList.add("ai-widget-button-ripple");

      const rect = element.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const x = event.clientX - rect.left - size / 2;
      const y = event.clientY - rect.top - size / 2;

      ripple.style.width = ripple.style.height = size + "px";
      ripple.style.left = x + "px";
      ripple.style.top = y + "px";

      element.appendChild(ripple);

      setTimeout(() => ripple.remove(), 600);
    }

    handleScroll() {
      const container = this.messageContainer;
      if (!container) return;

      const scrollButton = document.getElementById("ai-widget-scroll-bottom");
      const isNearBottom =
        container.scrollHeight - container.scrollTop - container.clientHeight <
        100;

      state.isAtBottom = isNearBottom;

      if (scrollButton) {
        if (isNearBottom) {
          scrollButton.classList.remove("visible");
        } else {
          scrollButton.classList.add("visible");
        }
      }
    }

    showToast(message, type = "default", duration = 3000) {
      const toast = document.createElement("div");
      toast.className = `ai-widget-toast ${type}`;
      toast.innerHTML = `
        ${
          type === "success"
            ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>'
            : type === "error"
            ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>'
            : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>'
        }
        <span>${message}</span>
      `;

      document.body.appendChild(toast);

      setTimeout(() => toast.classList.add("visible"), 10);

      setTimeout(() => {
        toast.classList.remove("visible");
        setTimeout(() => toast.remove(), 300);
      }, duration);
    }

    formatTime(date) {
      const now = new Date();
      const diff = now - date;
      const minutes = Math.floor(diff / 60000);

      if (minutes < 1) return "Just now";
      if (minutes < 60) return `${minutes}m ago`;

      const hours = Math.floor(minutes / 60);
      if (hours < 24) return `${hours}h ago`;

      return date.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
    }

    toggleWidget() {
      state.isMinimized = !state.isMinimized;
      if (state.isMinimized) {
        this.container.classList.add("minimized");
      } else {
        this.container.classList.remove("minimized");
        // Focus input when opening widget
        setTimeout(() => {
          if (this.inputField) {
            this.inputField.focus();
          }
        }, 300);
      }
    }

    toggleCart() {
      const modal = document.getElementById("ai-widget-cart-modal");
      if (modal.style.display === "none") {
        modal.style.display = "flex";
        this.renderCart();
      } else {
        modal.style.display = "none";
      }
    }

    async sendMessage() {
      const message = this.inputField.value.trim();
      if (!message || state.isLoading) return;

      console.log("🔵 Sending message:", message);
      console.log(
        "🔵 With session_id:",
        state.sessionId || "null (will create new)"
      );

      this.addMessage("user", message);
      this.inputField.value = "";
      this.inputField.style.height = "auto"; // Reset height
      this.inputField.focus();

      state.isLoading = true;
      const loadingId = this.addMessage("loading", "Thinking...");

      try {
        const requestPayload = {
          api_key: state.apiKey,
          client_id: state.clientId,
          domain: state.config.domain,
          message: message,
          session_id: state.sessionId || null,
        };

        console.log("🔵 Request payload:", requestPayload);

        const response = await fetch(CONFIG.apiEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestPayload),
        });

        const data = await response.json();
        console.log("🔵 Response data:", data);

        this.removeMessage(loadingId);

        if (data.error) {
          console.error("❌ API error:", data.error);
          this.addMessage("error", data.error);
        } else {
          // Handle session ID
          if (data.session_id) {
            const isNewSession = state.sessionId !== data.session_id;
            if (isNewSession) {
              console.log("✅ New session created:", data.session_id);
            } else {
              console.log("✅ Session reused:", data.session_id);
            }
            state.sessionId = data.session_id;
            this.saveSession();
          } else {
            console.warn("⚠️ No session_id in response!");
          }

          if (data.status === "processing" && data.task_id) {
            state.currentTaskId = data.task_id;
            this.addMessage(
              "loading",
              `Processing your request... (${Math.round(
                data.estimated_time / 1000
              )}s)`
            );
            this.startPolling(data.task_id);
          } else {
            this.addMessage("assistant", data.response);
          }
        }
      } catch (error) {
        this.removeMessage(loadingId);
        this.addMessage("error", "Failed to send message. Please try again.");
        console.error("❌ Send message error:", error);
      } finally {
        state.isLoading = false;
      }
    }

    startPolling(taskId) {
      let attempts = 0;

      state.pollingTimer = setInterval(async () => {
        attempts++;

        if (attempts > CONFIG.maxPollingAttempts) {
          clearInterval(state.pollingTimer);
          this.addMessage("error", "Request timed out. Please try again.");
          return;
        }

        try {
          const response = await fetch(
            `${CONFIG.apiEndpoint}/status?task_id=${taskId}`
          );
          const data = await response.json();

          if (data.status === "completed") {
            clearInterval(state.pollingTimer);
            this.addMessage("assistant", data.result.response);
          } else if (data.status === "failed") {
            clearInterval(state.pollingTimer);
            this.addMessage("error", data.error_message || "Request failed");
          }
        } catch (error) {
          console.error("❌ Polling error:", error);
        }
      }, CONFIG.pollingInterval);
    }

    addMessage(type, content) {
      const messageId = `msg-${Date.now()}-${Math.random()
        .toString(36)
        .substr(2, 9)}`;
      const timestamp = new Date();
      const messageEl = document.createElement("div");
      messageEl.className = `ai-widget-message ai-widget-message-${type}`;
      messageEl.id = messageId;

      let messageHTML = "";

      if (type === "user") {
        messageHTML = `
          <div class="ai-widget-message-wrapper">
            <div class="ai-widget-message-content">${this.escapeHtml(
              content
            )}</div>
          </div>
          <div class="ai-widget-message-time">${this.formatTime(
            timestamp
          )}</div>
        `;
      } else if (type === "assistant") {
        messageHTML = `
          <div class="ai-widget-message-wrapper">
            <div class="ai-widget-avatar" aria-label="AI Assistant">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
              </svg>
            </div>
            <div class="ai-widget-message-content">${this.parseMarkdown(
              content
            )}</div>
          </div>
          <div class="ai-widget-message-actions">
            <button class="ai-widget-copy-btn" onclick="window.aiWidgetInstance.copyMessage('${messageId}')" aria-label="Copy message">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
              </svg>
              <span>Copy</span>
            </button>
          </div>
          <div class="ai-widget-message-time">${this.formatTime(
            timestamp
          )}</div>
        `;
      } else if (type === "loading") {
        messageHTML = `
          <div class="ai-widget-message-wrapper">
            <div class="ai-widget-avatar" aria-label="AI Assistant">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
              </svg>
            </div>
            <div class="ai-widget-message-content">
              <div class="ai-widget-typing-indicator">
                <span></span><span></span><span></span>
              </div>
              <span>${content}</span>
            </div>
          </div>
        `;
      } else if (type === "error") {
        messageHTML = `
          <div class="ai-widget-message-wrapper">
            <div class="ai-widget-message-content ai-widget-error">${this.escapeHtml(
              content
            )}</div>
          </div>
        `;
      } else if (type === "system") {
        messageHTML = `
          <div class="ai-widget-message-wrapper">
            <div class="ai-widget-message-content ai-widget-system">${this.escapeHtml(
              content
            )}</div>
          </div>
        `;
      }

      messageEl.innerHTML = messageHTML;
      this.messageContainer.appendChild(messageEl);

      if (state.isAtBottom) {
        this.scrollToBottom();
      }

      state.messages.push({ id: messageId, type, content, timestamp });
      state.lastMessageTime = timestamp;

      return messageId;
    }

    copyMessage(messageId) {
      const message = state.messages.find((m) => m.id === messageId);
      if (!message) return;

      navigator.clipboard
        .writeText(message.content)
        .then(() => {
          const btn = document.querySelector(
            `#${messageId} .ai-widget-copy-btn`
          );
          if (btn) {
            const originalHTML = btn.innerHTML;
            btn.classList.add("copied");
            btn.innerHTML = `
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
              <span>Copied!</span>
            `;

            setTimeout(() => {
              btn.classList.remove("copied");
              btn.innerHTML = originalHTML;
            }, 2000);
          }
          this.showToast("Message copied to clipboard", "success");
        })
        .catch((err) => {
          console.error("Failed to copy:", err);
          this.showToast("Failed to copy message", "error");
        });
    }

    removeMessage(messageId) {
      const messageEl = document.getElementById(messageId);
      if (messageEl) messageEl.remove();
      state.messages = state.messages.filter((m) => m.id !== messageId);
    }

    scrollToBottom(smooth = false) {
      if (!this.messageContainer) return;

      if (smooth) {
        this.messageContainer.scrollTo({
          top: this.messageContainer.scrollHeight,
          behavior: "smooth",
        });
      } else {
        this.messageContainer.scrollTop = this.messageContainer.scrollHeight;
      }
    }

    renderCart() {
      const cartItemsEl = document.getElementById("ai-widget-cart-items");
      const cartTotalEl = document.getElementById("ai-widget-cart-total");

      if (state.cart.length === 0) {
        cartItemsEl.innerHTML =
          '<div class="ai-widget-cart-empty">Your cart is empty</div>';
        cartTotalEl.textContent = "$0";
        return;
      }

      let total = 0;
      cartItemsEl.innerHTML = state.cart
        .map((item) => {
          total += item.price * item.quantity;
          return `
          <div class="ai-widget-cart-item">
            <div class="ai-widget-cart-item-info">
              <strong>${item.name}</strong>
              <small>${item.details}</small>
            </div>
            <div class="ai-widget-cart-item-price">
              $${item.price} x ${item.quantity}
            </div>
            <button class="ai-widget-cart-item-remove" data-id="${item.id}">×</button>
          </div>
        `;
        })
        .join("");

      cartTotalEl.textContent = `$${total.toFixed(2)}`;

      cartItemsEl
        .querySelectorAll(".ai-widget-cart-item-remove")
        .forEach((btn) => {
          btn.addEventListener("click", (e) => {
            const itemId = e.target.getAttribute("data-id");
            this.removeFromCart(itemId);
          });
        });
    }

    addToCart(item) {
      state.cart.push(item);
      this.updateCartBadge();
      this.saveCart();
      this.showToast(`Added ${item.name} to cart`, "success");
    }

    removeFromCart(itemId) {
      const item = state.cart.find((i) => i.id === itemId);
      state.cart = state.cart.filter((item) => item.id !== itemId);
      this.updateCartBadge();
      this.renderCart();
      this.saveCart();
      if (item) {
        this.showToast(`Removed ${item.name} from cart`, "default");
      }
    }

    updateCartBadge() {
      const badge = document.getElementById("ai-widget-cart-count");
      const count = state.cart.length;
      badge.textContent = count;
      badge.style.display = count > 0 ? "flex" : "none";
    }

    saveSession() {
      try {
        localStorage.setItem("ai_widget_session_id", state.sessionId);
        console.log("✅ Session saved to localStorage:", state.sessionId);
      } catch (error) {
        console.warn(
          "⚠️ Could not save session (localStorage disabled?):",
          error.message
        );
      }
    }

    loadSession() {
      try {
        const sessionId = localStorage.getItem("ai_widget_session_id");
        if (sessionId) {
          state.sessionId = sessionId;
          console.log("✅ Session loaded from localStorage:", sessionId);
        } else {
          console.log("⚠️ No existing session in localStorage");
        }
      } catch (error) {
        console.warn(
          "⚠️ Could not load session (localStorage disabled?):",
          error.message
        );
      }
    }

    saveCart() {
      try {
        localStorage.setItem("ai_widget_cart", JSON.stringify(state.cart));
      } catch (error) {
        console.warn("⚠️ Could not save cart:", error.message);
      }
    }

    loadCart() {
      try {
        const cart = localStorage.getItem("ai_widget_cart");
        if (cart) {
          state.cart = JSON.parse(cart);
          this.updateCartBadge();
        }
      } catch (error) {
        console.warn("⚠️ Could not load cart:", error.message);
      }
    }

    escapeHtml(text) {
      const div = document.createElement("div");
      div.textContent = text;
      return div.innerHTML;
    }

    parseMarkdown(text) {
      text = text.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
      text = text.replace(/\*(.*?)\*/g, "<em>$1</em>");
      text = text.replace(/\n/g, "<br>");
      text = text.replace(/#{1,6}\s*(.*)/g, "<h3>$1</h3>");
      return text;
    }
  }

  window.aiWidget = function (command, options) {
    if (command === "init") {
      const widget = new AIWidget();
      widget.init(options);
      window.aiWidgetInstance = widget;
    }
  };
})();

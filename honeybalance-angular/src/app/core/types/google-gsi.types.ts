export interface GoogleCredentialResponse {
  credential: string;
  select_by: string;
}

export interface GooglePromptNotification {
  isNotDisplayed(): boolean;
  isSkippedMoment(): boolean;
  isDismissedMoment(): boolean;
  getNotDisplayedReason(): string;
  getSkippedReason(): string;
  getDismissedReason(): string;
}

export interface GoogleButtonConfig {
  theme?: 'outline' | 'filled_blue' | 'filled_black';
  size?: 'large' | 'medium' | 'small';
  text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
  type?: 'standard' | 'icon';
  locale?: string;
  width?: number;
  logo_alignment?: 'left' | 'center';
}

export interface GoogleAccountsId {
  initialize(config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
    nonce?: string;
  }): void;
  prompt(callback?: (notification: GooglePromptNotification) => void): void;
  renderButton(element: HTMLElement, config: GoogleButtonConfig): void;
  disableAutoSelect(): void;
  revoke(hint: string, callback: (done: { successful: boolean }) => void): void;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: GoogleAccountsId;
      };
    };
  }
}

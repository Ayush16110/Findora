export const CLAIM_MESSAGE_MIN = 10;
export const CLAIM_MESSAGE_MAX = 1000;

export const claimMessageRules = {
    required: 'Verification message is required',
    validate: (value) => {
        const trimmed = typeof value === 'string' ? value.trim() : '';
        if (!trimmed) return 'Verification message is required';
        if (trimmed.length < CLAIM_MESSAGE_MIN || trimmed.length > CLAIM_MESSAGE_MAX) {
            return `Verification message must be between ${CLAIM_MESSAGE_MIN} and ${CLAIM_MESSAGE_MAX} characters`;
        }
        return true;
    },
};

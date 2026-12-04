import styled from 'styled-components/macro';

export const Container = styled.div`
  width: 100%;
  margin-bottom: 8px;
`;

export const Form = styled.form`
  display: flex;
  align-items: center;
  gap: 8px;
`;

// Visible label, kept compact to fit the cart footer. Text is #b4b3b8 and the
// input border #8b8a90 on the #1b1a20 footer: 8.3:1 and 5.1:1, above the WCAG AA
// 4.5:1 text and 3:1 non-text minimums (R-02). The old #5b5a5e was 2.5:1.
export const Label = styled.label`
  color: #b4b3b8;
  text-transform: uppercase;
  white-space: nowrap;
`;

export const Input = styled.input`
  flex: 1;
  min-width: 0;
  box-sizing: border-box;
  padding: 6px 8px;
  border: 1px solid #8b8a90;
  color: #ececec;
  background-color: transparent;
  text-transform: uppercase;

  &:focus-visible {
    outline: 3px solid ${({ theme }) => theme.colors.secondary};
  }
`;

export const ApplyButton = styled.button`
  border: 0;
  padding: 7px 12px;
  color: #ececec;
  text-transform: uppercase;
  background-color: #0c0b10;
  cursor: pointer;

  transition: background-color 0.2s;

  &:hover:not(:disabled) {
    background-color: #000;
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  &:focus-visible {
    outline: 3px solid ${({ theme }) => theme.colors.secondary};
  }
`;

export const Applied = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 6px;
`;

export const AppliedCode = styled.span`
  color: ${({ theme }) => theme.colors.secondary};
  font-weight: bold;
`;

export const RemoveButton = styled.button`
  border: 0;
  padding: 2px 6px;
  color: #ececec;
  background-color: transparent;
  text-decoration: underline;
  cursor: pointer;

  &:focus-visible {
    outline: 3px solid ${({ theme }) => theme.colors.secondary};
  }
`;

// Always mounted. Messages are plain text, so they never rely on colour alone.
export const Message = styled.p`
  margin: 6px 0 0;
  color: #ececec;
  font-size: 0.9em;
`;

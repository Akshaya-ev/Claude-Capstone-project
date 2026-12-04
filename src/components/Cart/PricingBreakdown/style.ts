import styled from 'styled-components/macro';

export const Container = styled.div`
  width: 100%;
  margin: 0;
`;

export const Row = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin: 0;
  padding: 2px 0;
`;

// #b4b3b8 on the #1b1a20 footer is 8.3:1 (WCAG AA needs 4.5:1); the old
// #5b5a5e was 2.5:1 (R-02).
export const Label = styled.span`
  color: #b4b3b8;
  text-transform: uppercase;
`;

export const Value = styled.span`
  color: #b4b3b8;
  text-align: right;
`;

export const TotalValue = styled(Value)`
  color: ${({ theme }) => theme.colors.secondary};
  font-size: 22px;
`;

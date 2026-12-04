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

export const Label = styled.span`
  color: #5b5a5e;
  text-transform: uppercase;
`;

export const Value = styled.span`
  color: #5b5a5e;
  text-align: right;
`;

export const TotalValue = styled(Value)`
  color: ${({ theme }) => theme.colors.secondary};
  font-size: 22px;
`;

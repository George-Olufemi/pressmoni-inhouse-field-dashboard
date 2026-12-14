import { api, getErrorMessage } from "./index";

export const getCommissionAggregate = async () => {
  try {
    const response = await api.get(
      `/prm-gwy/in-house/payment-mgt/payment/v1.0/payment-record/getFieldAgentCommissionSummary`,
    );
    return response?.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

export const getAllCommissions = async () => {
  try {
    const response = await api.get(
      `/prm-gwy/in-house/payment-mgt/payment/v1.0/payment-record/getAllFieldCommissions`,
    );
    return response?.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

export const getTotalWithdrawnAmount = async () => {
  try {
    const response = await api.get(
      `/prm-gwy/in-house/payment-mgt/payment/v1.0/payment-record/totalWithdrawCommission`,
    );
    return response?.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

export const withdrawCommission = async (amount: string, accountNumber: string) => {
  try {
    const response = await api.post(
      `/prm-gwy/in-house/payment-mgt/payment/v1.0/payment-record/withdrawCommission`,
      {
        amount,
        accountNumber,
      },
    );
    return response?.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

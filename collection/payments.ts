import { api, getErrorMessage } from "./index";

export const getAllMembersPayment = async () => {
  try {
    const response = await api.get(
      `/prm-gwy/in-house/payment-mgt/payment/v1.0/payment-record/getAllPayments`,
    );
    return response?.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

export const getMemberPaymentById = async (memberId: string) => {
  if (!memberId) throw new Error("Member id is required");
  try {
    const response = await api.get(
      `/prm-gwy/in-house/payment-mgt/payment/v1.0/payment-record/getPaymentById/${memberId}`,
    );
    return response?.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

export const updatePaymentStatus = async (
  memberId: string,
  paymentId: string,
) => {
  if (!memberId) throw new Error("Member id is required");
  try {
    const response = await api.post(
      `/prm-gwy/in-house/payment-mgt/payment/v1.0/payment-record/createMemberShipFeePayment/memberId/${memberId}/payment/${paymentId}`,
      {
        memberId,
        paymentId,
      },
    );
    return response?.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

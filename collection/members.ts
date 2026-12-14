import { api, getErrorMessage } from "./index";

export const getAllMembers = async () => {
  try {
    const response = await api.get(
      `/prm-gwy/in-house/field-agent-mgt/field-agent/v1.0/field-agent-record/fieldAgentGetAllMembers`,
    );
    return response?.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

export const getMemberById = async (memberId: string) => {
  if (!memberId) throw new Error("Member id is required");
  try {
    const response = await api.get(
      `/prm-gwy/in-house/field-agent-mgt/field-agent/v1.0/field-agent-record/fieldAgentGetMemberById/${memberId}`,
    );
    return response?.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

export const editMemberData = async (memberId: string) => {
  if (!memberId) throw new Error("Member id is required");
  try {
    const response = await api.put(
      `/prm-gwy/in-house/field-agent-mgt/field-agent/v1.0/field-agent-record/fieldAgentUpdateMember/${memberId}`,
    );
    return response?.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

export const updatePaymentStatus = async (memberId: string) => {
  if (!memberId) throw new Error("Member id is required");
  try {
    const response = await api.put(
      `/prm-gwy/in-house/field-agent-mgt/field-agent/v1.0/field-agent-record/fieldAgentReceivedPayment/${memberId}`,
    );
    return response?.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

export const deleteMember = async (memberId: string) => {
  if (!memberId) throw new Error("Member id is required");
  try {
    const response = await api.delete(
      `/prm-gwy/in-house/field-agent-mgt/field-agent/v1.0/field-agent-record/fieldAgentDeleteMembe/${memberId}`,
    );
    return response?.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

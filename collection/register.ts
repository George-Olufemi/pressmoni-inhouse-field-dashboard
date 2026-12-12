import { api, getErrorMessage } from ".";

export const createMember = async (payload: any) => {
  try {
    const response = await api.post(
      "/prm-gwy/in-house/field-agent-mgt/field-agent/v1.0/field-agent-record/fieldAgentCreateMember",
      payload,
    );
    return response?.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

import { api, getErrorMessage } from ".";

export const getOverviewStats = async () => {
  try {
    const response = await api.get(
      "/prm-gwy/in-house/field-agent-mgt/field-agent/v1.0/field-agent-record/agentGetOverviewMembers",
    );
    return response?.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};

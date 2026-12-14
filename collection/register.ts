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

export const uploadMemberImage = async (file: File): Promise<string> => {
  try {
    const formData = new FormData();
    formData.append("attachments", file, file.name);
    const response = await api.post(
      `/prm-gwy/in-house/email-mgt/email/v1.0/email-record/sendEmailWithAttachment`,
      formData,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    const url = response?.data?.data;
    if (typeof url !== "string" || !url) {
      throw new Error("Upload did not return a URL");
    }
    return url;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
};
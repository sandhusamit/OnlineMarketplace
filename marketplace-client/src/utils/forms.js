// Look up the server-side validation message for a field (ApiErrorResponse.fieldErrors).
export const fieldError = (error, field) =>
    error?.fieldErrors?.find((f) => f.field === field)?.message;

export const formValue = (event) => {
    const { name, value, type, checked } = event.target;
    return [name, type === "checkbox" ? checked : value];
};

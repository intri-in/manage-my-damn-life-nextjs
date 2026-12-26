export type GenericAPIResponse = {
    success: boolean,
    data?: GenericAPIResponseData
}

type GenericAPIResponseData = {
    message?: any,
    details?:any
}
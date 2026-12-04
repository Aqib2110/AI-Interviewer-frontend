import { authenticatedRequest, tenantRequest } from "./api";






export const dashboardService = {
  getOrgOverview(orgId) {

    return tenantRequest(`/api/v1/organization/${orgId}/dashboard/overview`,{
    method:"GET",
   });
  },
  getIndividualOverview() {
   return authenticatedRequest("/api/v1/user/dashboard/overview",{
    method:"GET"
   });
  },
};

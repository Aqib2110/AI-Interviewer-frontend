import { apiRequest, authenticatedRequest, tenantRequest } from "./api";

export const resumesService = {
  getResumes(token) {
    return apiRequest("/api/v1/user/resume",{
      method:"GET"
    },true,token)

  },
 upload(file, token) {
  const formData = new FormData();
  formData.append("file", file);

  return apiRequest(
    "/api/v1/user/resume/upload",
    {
      method: "POST",
      body: formData,
    },
    true,
    token
  );
}
};

export const notificationsService = {
  list(context) 
  {
     if(context == "individual")
     {
    return tenantRequest("/api/v1/user/notifications",{
      method:"GET"
    })
     }
      return tenantRequest("/api/v1/organization/notifications",{
      method:"GET"
    })
   
  },
  markAllRead(context,notificationIds) {
    return tenantRequest(`/api/v1/${context == "individual" ? "user" : "organization"}/notification`,{
      method:"POST",
      body:JSON.stringify({notificationIds})
    })
  }
};

export const searchService = {
 search(context,query)
 {
  if(context == "individual")
  {
    return authenticatedRequest(`/api/v1/user/search?q=${query}`,{
      method:"GET"
    })
  }
   return tenantRequest(`/api/v1/organization/search?q=${query}`,{
      method:"GET"
    })
 }
};

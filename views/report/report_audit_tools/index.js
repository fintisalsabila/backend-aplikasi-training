// <% layout('../partials/layout') -%>
// <div class="right_col" role="main">
//     <div class="">
//         <div class="clearfix"></div>
//         <div class="row">
//             <div class="col-md-12 col-sm-12 col-xs-12">
//                 <div class="x_panel">
//                     <div class="x_title">
//                         <h2>Audit Tools Report</h2>
//                         <div class="clearfix"></div>
//                     </div>
//                     <div class="x_content">
//                         <!-- Button to export data to Excel -->
//                         <a href="/Report/ExportAuditTools" class="btn btn-success">Export to Excel</a>

//                         <!-- Table showing audit tools data -->
//                         <table class="table table-striped">
//                             <thead>
//                                 <tr>
//                                     <th>IdTool</th>
//                                     <th>Tool Name</th>
//                                     <th>Tool Detail</th>
//                                     <th>Status</th>
//                                     <th>Created At</th>
//                                     <th>Updated At</th>
//                                 </tr>
//                             </thead>
//                             <tbody>
//                                 <% data.forEach(function(tool) { %>
//                                     <tr>
//                                         <td><%= tool.IdTool %></td>
//                                         <td><%= tool.toolName %></td>
//                                         <td><%= tool.toolDetail %></td>
//                                         <td><%= tool.status %></td>
//                                         <td><%= tool.created_at %></td>
//                                         <td><%= tool.updatedAt %></td>
//                                     </tr>
//                                 <% }) %>
//                             </tbody>
//                         </table>
//                     </div>
//                 </div>
//             </div>
//         </div>
//     </div>
// </div>
// <%- partial('../partials/footer') %>

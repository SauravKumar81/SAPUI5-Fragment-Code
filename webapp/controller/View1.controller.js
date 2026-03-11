sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/Fragment",
    "sap/m/MessageToast",
    "sap/ui/model/json/JSONModel",
    "sap/ui/export/Spreadsheet",    // Add this
    "sap/ui/export/library"         // Add this
], function (Controller, Fragment, MessageToast, JSONModel, Spreadsheet, exportLibrary) {
    "use strict";

    return Controller.extend("project1.controller.View1", {

        onInit: function () {
            // Initialize JSON model with empty employees array
            var oEmployeeModel = new JSONModel({
                employees: []
            });
            this.getView().setModel(oEmployeeModel);
        },

        onOpenCreateDialog: function () {
            var oView = this.getView();

            if (!this.oDialog) {
                Fragment.load({
                    id: oView.getId(),
                    name: "project1.fragment.CreateEmployee",
                    controller: this
                }).then(function (oDialog) {
                    oView.addDependent(oDialog);
                    this.oDialog = oDialog;
                    oDialog.open();
                }.bind(this));
            } else {
                this.oDialog.open();
            }
        },

        onSearchEmployee: function (oEvent) {

            var sQuery = oEvent.getParameter("newValue");

            var oTable = this.byId("employeeTable");
            var oBinding = oTable.getBinding("items");

            var aFilters = [];

            if (sQuery && sQuery.length > 0) {

                var oFilterName = new sap.ui.model.Filter(
                    "name",
                    sap.ui.model.FilterOperator.Contains,
                    sQuery
                );

                var oFilterEmail = new sap.ui.model.Filter(
                    "email",
                    sap.ui.model.FilterOperator.Contains,
                    sQuery
                );

                var oFilterDept = new sap.ui.model.Filter(
                    "department",
                    sap.ui.model.FilterOperator.Contains,
                    sQuery
                );

                aFilters.push(new sap.ui.model.Filter({
                    filters: [oFilterName, oFilterEmail, oFilterDept],
                    and: false
                }));
            }

            oBinding.filter(aFilters);
        },

        onSave: function () {
            var sName = this.byId("empName").getValue();
            var sEmail = this.byId("empEmail").getValue();
            var sDept = this.byId("deptInput").getValue();

            if (!sName || !sEmail || !sDept) {
                MessageToast.show("Please fill all fields");
                return;
            }

            var oModel = this.getView().getModel();
            var aEmployees = oModel.getProperty("/employees");

            // Add new employee
            aEmployees.push({
                name: sName,
                email: sEmail,
                department: sDept
            });

            // Update model
            oModel.setProperty("/employees", aEmployees);

            MessageToast.show("Employee saved: " + sName);

            // Clear inputs and close dialog
            this.oDialog.close();

            this.byId("empName").setValue("");
            this.byId("empEmail").setValue("");
            this.byId("deptInput").setValue("");
        },

        onCancel: function () {
            this.oDialog.close();
        },

        onRowPress: function (oEvent) {
            var oItem = oEvent.getSource();
            var oCtx = oItem.getBindingContext();
            this._selectedIndex = parseInt(oCtx.getPath().split("/").pop(), 10); // store selected employee index

            var oView = this.getView();

            if (!this._employeeDialog) {
                Fragment.load({
                    id: oView.getId(),
                    name: "project1.fragment.EmployeeActions",
                    controller: this
                }).then(function (oDialog) {
                    oView.addDependent(oDialog);
                    this._employeeDialog = oDialog;

                    // bind selected employee data to dialog
                    oDialog.setBindingContext(oCtx);
                    oDialog.open();
                }.bind(this));
            } else {
                this._employeeDialog.setBindingContext(oCtx);
                this._employeeDialog.open();
            }
        },

        // Save changes after editing employee in dialog
        onEditEmployee: function () {
            var oModel = this.getView().getModel();
            var aEmployees = oModel.getProperty("/employees");

            var sName = this.byId("dlgEmpName").getValue();
            var sEmail = this.byId("dlgEmpEmail").getValue();
            var sDept = this.byId("dlgEmpDept").getValue();

            aEmployees[this._selectedIndex] = {
                name: sName,
                email: sEmail,
                department: sDept
            };

            oModel.setProperty("/employees", aEmployees);
            this._employeeDialog.close();
            sap.m.MessageToast.show("Employee updated");
        },

        // Delete employee from dialog
        onDeleteEmployeeFromDialog: function () {
            var oModel = this.getView().getModel();
            var aEmployees = oModel.getProperty("/employees");

            aEmployees.splice(this._selectedIndex, 1);
            oModel.setProperty("/employees", aEmployees);

            this._employeeDialog.close();
            sap.m.MessageToast.show("Employee deleted");
        },

        onCloseEmployeeDialog: function () {
            this._employeeDialog.close();
        },

        onValueHelp: function () {
            var oView = this.getView();

            if (!this.oValueHelp) {
                Fragment.load({
                    id: oView.getId(),
                    name: "project1.fragment.ValueHelp",
                    controller: this
                }).then(function (oDialog) {
                    oView.addDependent(oDialog);
                    this.oValueHelp = oDialog;
                    oDialog.open();
                }.bind(this));
            } else {
                this.oValueHelp.open();
            }
        },

        onDeptSelect: function (oEvent) {
            var oSelectedItem = oEvent.getParameter("selectedItem");
            if (oSelectedItem) {
                var sDept = oSelectedItem.getTitle();
                this.byId("deptInput").setValue(sDept);
            }
        },

        onDeleteEmployee: function (oEvent) {
            var oButton = oEvent.getSource();                   // The pressed delete button
            var oItem = oButton.getParent();                    // The ColumnListItem containing the button
            var oCtx = oItem.getBindingContext();               // The context of the clicked row
            var sPath = oCtx.getPath();                         // e.g. /employees/2

            var oModel = this.getView().getModel();
            var aEmployees = oModel.getProperty("/employees");

            // Extract index from binding path "/employees/2" → 2
            var iIndex = parseInt(sPath.split("/").pop(), 10);

            // Remove employee at index
            aEmployees.splice(iIndex, 1);

            // Update model property to refresh table
            oModel.setProperty("/employees", aEmployees);

            sap.m.MessageToast.show("Employee deleted");
        },// 1. Handle which menu item was clicked
        onExportSelect: function (oEvent) {
            var sKey = oEvent.getParameter("item").getKey();
            
            if (sKey === "excel") {
                this.onExportExcel();
            } else if (sKey === "word") {
                this.onExportWord();
            } else if (sKey === "pdf") {
                this.onExportPDF();
            }
        },

        // 2. Native SAPUI5 Excel Export
        onExportExcel: function () {
            var aEmployees = this.getView().getModel().getProperty("/employees");

            if (!aEmployees || aEmployees.length === 0) {
                MessageToast.show("No data to export!");
                return;
            }

            var aCols = [
                { label: 'Name', property: 'name', type: exportLibrary.EdmType.String },
                { label: 'Email', property: 'email', type: exportLibrary.EdmType.String },
                { label: 'Department', property: 'department', type: exportLibrary.EdmType.String }
            ];

            var oSettings = {
                workbook: { columns: aCols, hierarchyLevel: 'Level' },
                dataSource: aEmployees,
                fileName: 'Employee_List.xlsx',
                worker: false // Keeps it running synchronously for local JSON
            };

            var oSheet = new Spreadsheet(oSettings);
            oSheet.build().finally(function () {
                oSheet.destroy();
            });
        },

        // 3. JavaScript HTML-to-Word Blob trick
        onExportWord: function () {
            var aEmployees = this.getView().getModel().getProperty("/employees");

            if (!aEmployees || aEmployees.length === 0) {
                MessageToast.show("No data to export!");
                return;
            }

            // Create an HTML table structure
            var sHtml = "<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>Export HTML To Doc</title></head><body>";
            sHtml += "<h2>Employee List</h2><table border='1'><tr><th>Name</th><th>Email</th><th>Department</th></tr>";
            
            aEmployees.forEach(function (emp) {
                sHtml += "<tr><td>" + emp.name + "</td><td>" + emp.email + "</td><td>" + emp.department + "</td></tr>";
            });
            sHtml += "</table></body></html>";

            // Create a Blob and trigger download
            var url = 'data:application/vnd.ms-word;charset=utf-8,' + encodeURIComponent(sHtml);
            var downloadLink = document.createElement("a");
            document.body.appendChild(downloadLink);
            downloadLink.href = url;
            downloadLink.download = 'Employee_List.doc';
            downloadLink.click();
            document.body.removeChild(downloadLink);
        },

        // 4. PDF Placeholder 
onExportPDF: function () {
    var aEmployees = this.getView().getModel().getProperty("/employees");
    // ... validation code ...

    // Use the window object to access the loaded library
    const { jsPDF } = window.jspdf; 
    var doc = new jsPDF();

    var aBody = aEmployees.map(function(emp) {
        return [emp.name, emp.email, emp.department];
    });

    doc.autoTable({
        head: [['Name', 'Email', 'Department']],
        body: aBody,
        startY: 20
    });

    doc.save('Employee_List.pdf');
}

    });
});
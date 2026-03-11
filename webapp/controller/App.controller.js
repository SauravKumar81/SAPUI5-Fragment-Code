sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/Fragment",
    "sap/ui/model/json/JSONModel"
], function (BaseController, Fragment, JSONModel) {
    "use strict";

    return BaseController.extend("project1.controller.App", {

        onInit: function () {

            // Create JSON model for employees
            var oModel = new JSONModel({
                employees: []
            });

            this.getView().setModel(oModel);

            this._editIndex = null;
        },


        // Open dialog for creating employee
        onOpenCreateEmployee: function () {

            var oView = this.getView();

            if (!this.oDialog) {

                Fragment.load({
                    id: oView.getId(),
                    name: "project1.fragment.CreateEmployee",
                    controller: this
                }).then(function (oDialog) {

                    oView.addDependent(oDialog);
                    this.oDialog = oDialog;

                    this.byId("saveBtn").setVisible(true);
                    this.byId("editBtn").setVisible(false);
                    this.byId("deleteBtn").setVisible(false);

                    this.clearFields();

                    oDialog.open();

                }.bind(this));

            } else {

                this.byId("saveBtn").setVisible(true);
                this.byId("editBtn").setVisible(false);
                this.byId("deleteBtn").setVisible(false);

                this.clearFields();

                this.oDialog.open();
            }
        },


        // Save new employee
        onSave: function () {

            var empId = this.byId("empId").getValue();
            var empName = this.byId("empName").getValue();
            var dept = this.byId("deptInput").getValue();

            var oModel = this.getView().getModel();
            var aEmployees = oModel.getProperty("/employees");

            aEmployees.push({
                empId: empId,
                empName: empName,
                dept: dept
            });

            oModel.setProperty("/employees", aEmployees);

            this.oDialog.close();
        },


        // Row click event
        onRowClick: function (oEvent) {

            var oItem = oEvent.getParameter("listItem");
            var oData = oItem.getBindingContext().getObject();

            this._editIndex = oItem.getBindingContext().getPath().split("/")[2];

            this.onOpenCreateEmployee();

            setTimeout(function () {

                this.byId("empId").setValue(oData.empId);
                this.byId("empName").setValue(oData.empName);
                this.byId("deptInput").setValue(oData.dept);

                this.byId("saveBtn").setVisible(false);
                this.byId("editBtn").setVisible(true);
                this.byId("deleteBtn").setVisible(true);

            }.bind(this), 200);
        },


        // Update employee
        onUpdateEmployee: function () {

            var oModel = this.getView().getModel();
            var aEmployees = oModel.getProperty("/employees");

            aEmployees[this._editIndex] = {
                empId: this.byId("empId").getValue(),
                empName: this.byId("empName").getValue(),
                dept: this.byId("deptInput").getValue()
            };

            oModel.setProperty("/employees", aEmployees);

            this.oDialog.close();
        },


        // Delete employee
        onDeleteEmployee: function () {

            var oModel = this.getView().getModel();
            var aEmployees = oModel.getProperty("/employees");

            aEmployees.splice(this._editIndex, 1);

            oModel.setProperty("/employees", aEmployees);

            this.oDialog.close();
        },


        // Clear input fields
        clearFields: function () {

            this.byId("empId").setValue("");
            this.byId("empName").setValue("");
            this.byId("deptInput").setValue("");

        },


        // Cancel dialog
        onCancel: function () {
            this.oDialog.close();
        }

    });

});
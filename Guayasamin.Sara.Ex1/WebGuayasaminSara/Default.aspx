<%@ Page Language="C#" AutoEventWireup="true" CodeBehind="Default.aspx.cs" Inherits="WebGuayasaminSara.Default" %>

<!DOCTYPE html>

<html xmlns="http://www.w3.org/1999/xhtml">
<head runat="server">
<meta http-equiv="Content-Type" content="text/html; charset=utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
    <title>Hábitos positivos</title>
    <link href="css/site.css" rel="stylesheet" type="text/css" />
</head>
<body>
    <form id="form1" runat="server">
        <div class="topbar">
            <h1 class="brand">Hábitos<span>+</span></h1>
            <span class="author">Sara Guayasamín</span>
        </div>

        <div class="content">
            <div class="intro">
                <h2>Hábitos positivos</h2>
                <p>Registra los hábitos que quieres desarrollar, su frecuencia y tu meta en días.</p>
            </div>

            <div class="card">
                <h3><asp:Label ID="lblFormTitle" runat="server" Text="Nuevo hábito"></asp:Label></h3>
                <asp:HiddenField ID="hfHabitId" runat="server" />
                <div class="form-grid">
                    <div class="field field-wide">
                        <asp:Label ID="lblHabit" runat="server" AssociatedControlID="txtHabit" Text="Hábito"></asp:Label>
                        <asp:TextBox ID="txtHabit" runat="server" CssClass="input" MaxLength="100" placeholder="Ej.: Leer 20 minutos"></asp:TextBox>
                    </div>
                    <div class="field">
                        <asp:Label ID="lblFrequency" runat="server" AssociatedControlID="ddlFrequency" Text="Frecuencia"></asp:Label>
                        <asp:DropDownList ID="ddlFrequency" runat="server" CssClass="input"></asp:DropDownList>
                    </div>
                    <div class="field">
                        <asp:Label ID="lblGoalDays" runat="server" AssociatedControlID="txtGoalDays" Text="Meta en días"></asp:Label>
                        <asp:TextBox ID="txtGoalDays" runat="server" CssClass="input" MaxLength="4" placeholder="Ej.: 30"></asp:TextBox>
                    </div>
                    <div class="field">
                        <asp:Label ID="lblStartDate" runat="server" AssociatedControlID="txtStartDate" Text="Fecha de inicio"></asp:Label>
                        <asp:TextBox ID="txtStartDate" runat="server" CssClass="input" MaxLength="10" placeholder="dd/mm/aaaa"></asp:TextBox>
                    </div>
                    <div class="field field-check">
                        <asp:CheckBox ID="chkActive" runat="server" Text="Activo" Checked="true" />
                    </div>
                </div>
                <div class="actions">
                    <asp:Button ID="btnSave" runat="server" Text="Registrar hábito" CssClass="btn" OnClick="BtnSave_Click" />
                    <asp:Button ID="btnCancel" runat="server" Text="Cancelar" CssClass="btn btn-secondary" OnClick="BtnCancel_Click" Visible="false" />
                    <asp:Label ID="lblMessage" runat="server" CssClass="message"></asp:Label>
                </div>
            </div>

            <div class="card table-card">
                <asp:GridView ID="gvHabits" runat="server" AutoGenerateColumns="False"
                    CssClass="habits" GridLines="None" EmptyDataText="Todavía no hay hábitos registrados."
                    AllowPaging="True" PageSize="10"
                    OnPageIndexChanging="GvHabits_PageIndexChanging"
                    OnRowCommand="GvHabits_RowCommand">
                    <PagerStyle CssClass="pager" />
                    <EmptyDataRowStyle CssClass="empty" />
                    <Columns>
                        <asp:BoundField DataField="ID_HABITO" HeaderText="ID"
                            HeaderStyle-CssClass="col-id" ItemStyle-CssClass="col-id" />
                        <asp:BoundField DataField="HABITO" HeaderText="Hábito" ItemStyle-CssClass="col-name" />
                        <asp:BoundField DataField="FRECUENCIA" HeaderText="Frecuencia" />
                        <asp:TemplateField HeaderText="Meta (días)" HeaderStyle-CssClass="col-num" ItemStyle-CssClass="col-num">
                            <ItemTemplate><%# Eval("META_DIAS") %></ItemTemplate>
                        </asp:TemplateField>
                        <asp:TemplateField HeaderText="Fecha de inicio">
                            <ItemTemplate><%# Eval("FECHA_INICIO", "{0:dd/MM/yyyy}") %></ItemTemplate>
                        </asp:TemplateField>
                        <asp:TemplateField HeaderText="Fecha meta">
                            <ItemTemplate><%# Eval("FECHA_META", "{0:dd/MM/yyyy}") %></ItemTemplate>
                        </asp:TemplateField>
                        <asp:TemplateField HeaderText="Activo">
                            <ItemTemplate>
                                <span class='<%# (bool)Eval("ACTIVO") ? "badge badge-on" : "badge badge-off" %>'><%# (bool)Eval("ACTIVO") ? "Sí" : "No" %></span>
                            </ItemTemplate>
                        </asp:TemplateField>
                        <asp:TemplateField HeaderText="Acciones" ItemStyle-CssClass="col-actions">
                            <ItemTemplate>
                                <asp:LinkButton ID="lnkEdit" runat="server" CssClass="link" CommandName="EditHabit"
                                    CommandArgument='<%# Eval("ID_HABITO") %>'>Editar</asp:LinkButton>
                                <asp:LinkButton ID="lnkDelete" runat="server" CssClass="link link-danger" CommandName="DeleteHabit"
                                    CommandArgument='<%# Eval("ID_HABITO") %>'
                                    OnClientClick="return confirm('¿Eliminar este hábito?');">Eliminar</asp:LinkButton>
                            </ItemTemplate>
                        </asp:TemplateField>
                    </Columns>
                </asp:GridView>
            </div>
        </div>
    </form>
</body>
</html>

using System;
using System.Configuration;
using System.Globalization;
using System.Web.UI.WebControls;
using EntityLayer.GuayasaminSara.Util;

namespace WebGuayasaminSara
{
    public partial class Default : System.Web.UI.Page
    {
        string strConnString = ConfigurationManager.ConnectionStrings["BDD_HabitosConnectionString"].ConnectionString;

        protected void Page_Load(object sender, EventArgs e)
        {
            if (!Page.IsPostBack)
            {
                ddlFrequency.DataSource = Constants.FREQUENCIES;
                ddlFrequency.DataBind();
                ClearForm();
                LoadHabits();
            }
        }

        private void LoadHabits()
        {
            gvHabits.DataSource = new BLL.GuayasaminSara.Habit(strConnString).Read();
            gvHabits.DataBind();
        }

        private void ClearForm()
        {
            hfHabitId.Value = string.Empty;
            txtHabit.Text = string.Empty;
            ddlFrequency.SelectedIndex = 0;
            txtGoalDays.Text = string.Empty;
            txtStartDate.Text = DateTime.Today.ToString(Constants.DATE_FORMAT, CultureInfo.InvariantCulture);
            chkActive.Checked = true;
            lblFormTitle.Text = "Nuevo hábito";
            btnSave.Text = "Registrar hábito";
            btnCancel.Visible = false;
        }

        private void ShowMessage(string message, bool isError)
        {
            lblMessage.Text = message;
            lblMessage.CssClass = isError ? "message message-error" : "message message-success";
        }

        protected void BtnSave_Click(object sender, EventArgs e)
        {
            int goalDays;
            if (!int.TryParse(txtGoalDays.Text.Trim(), out goalDays))
            {
                ShowMessage("La meta en días debe ser un número entero.", true);
                return;
            }
            DateTime startDate;
            if (!DateTime.TryParseExact(txtStartDate.Text.Trim(), Constants.DATE_FORMAT, CultureInfo.InvariantCulture, DateTimeStyles.None, out startDate))
            {
                ShowMessage("La fecha de inicio debe tener el formato dd/mm/aaaa.", true);
                return;
            }

            EntityLayer.GuayasaminSara.Habit habit = new EntityLayer.GuayasaminSara.Habit();
            habit.ID = hfHabitId.Value == string.Empty ? 0 : Convert.ToInt32(hfHabitId.Value);
            habit.HabitName = txtHabit.Text.Trim();
            habit.Frequency = ddlFrequency.SelectedValue;
            habit.GoalDays = goalDays;
            habit.StartDate = startDate;
            habit.Active = chkActive.Checked;

            BLL.GuayasaminSara.Habit bllHabit = new BLL.GuayasaminSara.Habit(strConnString);
            string messageValidations = bllHabit.ValidationsRequired(habit);
            if (messageValidations != string.Empty)
            {
                ShowMessage(messageValidations, true);
                return;
            }
            messageValidations = bllHabit.ValidationsDuplicated(habit);
            if (messageValidations != string.Empty)
            {
                ShowMessage(messageValidations, true);
                return;
            }

            if (habit.ID == 0)
            {
                bllHabit.Save(habit);
                ShowMessage("Hábito registrado correctamente.", false);
            }
            else if (bllHabit.Update(habit) > 0)
            {
                ShowMessage("Hábito actualizado correctamente.", false);
            }
            else
            {
                ShowMessage("El hábito ya no existe.", true);
            }
            ClearForm();
            LoadHabits();
        }

        protected void BtnCancel_Click(object sender, EventArgs e)
        {
            ClearForm();
            lblMessage.Text = string.Empty;
        }

        protected void GvHabits_RowCommand(object sender, GridViewCommandEventArgs e)
        {
            if (e.CommandName != "EditHabit" && e.CommandName != "DeleteHabit")
            {
                return;
            }
            int idHabit = Convert.ToInt32(e.CommandArgument);
            BLL.GuayasaminSara.Habit bllHabit = new BLL.GuayasaminSara.Habit(strConnString);

            if (e.CommandName == "EditHabit")
            {
                EntityLayer.GuayasaminSara.Habit habit = bllHabit.GetHabitById(idHabit);
                if (habit == null)
                {
                    ShowMessage("El hábito ya no existe.", true);
                    LoadHabits();
                    return;
                }
                hfHabitId.Value = habit.ID.ToString();
                txtHabit.Text = habit.HabitName;
                ddlFrequency.SelectedValue = habit.Frequency;
                txtGoalDays.Text = habit.GoalDays.ToString();
                txtStartDate.Text = habit.StartDate.ToString(Constants.DATE_FORMAT, CultureInfo.InvariantCulture);
                chkActive.Checked = habit.Active;
                lblFormTitle.Text = "Editar hábito #" + habit.ID;
                btnSave.Text = "Guardar cambios";
                btnCancel.Visible = true;
                lblMessage.Text = string.Empty;
            }
            else
            {
                bllHabit.Delete(idHabit);
                if (hfHabitId.Value == idHabit.ToString())
                {
                    ClearForm();
                }
                ShowMessage("Hábito eliminado.", false);
                LoadHabits();
            }
        }

        protected void GvHabits_PageIndexChanging(object sender, GridViewPageEventArgs e)
        {
            gvHabits.PageIndex = e.NewPageIndex;
            LoadHabits();
        }
    }
}

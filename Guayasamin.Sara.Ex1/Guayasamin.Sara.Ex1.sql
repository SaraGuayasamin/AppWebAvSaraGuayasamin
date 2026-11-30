/* ==========================================================================
   Guayasamin.Sara.Ex1 - Base de datos de hábitos positivos
   --------------------------------------------------------------------------
   Crea la base BDD_Habitos, el usuario de la aplicación (usr_habitos),
   la tabla TBL_HABITO y datos iniciales. Se puede ejecutar varias veces.
   Servidor: localhost,14333 (SQL Server en Docker), conectado como sa.
   ========================================================================== */

USE [master];
GO

IF DB_ID(N'BDD_Habitos') IS NULL
    CREATE DATABASE [BDD_Habitos];
GO

IF NOT EXISTS (SELECT 1 FROM sys.server_principals WHERE name = N'usr_habitos')
    CREATE LOGIN [usr_habitos] WITH PASSWORD = N'Politecnica1', CHECK_POLICY = OFF, DEFAULT_DATABASE = [BDD_Habitos];
GO

USE [BDD_Habitos];
GO

IF NOT EXISTS (SELECT 1 FROM sys.database_principals WHERE name = N'usr_habitos')
    CREATE USER [usr_habitos] FOR LOGIN [usr_habitos];
GO

ALTER ROLE [db_datareader] ADD MEMBER [usr_habitos];
ALTER ROLE [db_datawriter] ADD MEMBER [usr_habitos];
GO

-- === TBL_HABITO ==========================================================
-- FRECUENCIA: Diaria, Semanal o Mensual. ACTIVO: 1 = Sí, 0 = No.
IF OBJECT_ID(N'dbo.TBL_HABITO', N'U') IS NULL
BEGIN
    CREATE TABLE [dbo].[TBL_HABITO] (
        [ID_HABITO]    INT IDENTITY(1,1) NOT NULL CONSTRAINT [PK_TBL_HABITO] PRIMARY KEY,
        [HABITO]       NVARCHAR(100)     NOT NULL CONSTRAINT [UQ_TBL_HABITO_HABITO] UNIQUE,
        [FRECUENCIA]   NVARCHAR(20)      NOT NULL CONSTRAINT [CK_TBL_HABITO_FRECUENCIA] CHECK ([FRECUENCIA] IN (N'Diaria', N'Semanal', N'Mensual')),
        [META_DIAS]    INT               NOT NULL CONSTRAINT [CK_TBL_HABITO_META_DIAS] CHECK ([META_DIAS] > 0),
        [FECHA_INICIO] DATETIME          NOT NULL,
        [ACTIVO]       BIT               NOT NULL CONSTRAINT [DF_TBL_HABITO_ACTIVO] DEFAULT (1)
    );
END
GO

-- === Datos iniciales =====================================================
IF NOT EXISTS (SELECT 1 FROM [dbo].[TBL_HABITO])
BEGIN
    INSERT INTO [dbo].[TBL_HABITO] ([HABITO], [FRECUENCIA], [META_DIAS], [FECHA_INICIO], [ACTIVO]) VALUES
        (N'Leer 20 minutos',              N'Diaria',  30,  '20261101', 1),
        (N'Beber 2 litros de agua',       N'Diaria',  21,  '20261110', 1),
        (N'Hacer ejercicio 30 minutos',   N'Semanal', 60,  '20261015', 1),
        (N'Meditar 10 minutos',           N'Diaria',  14,  '20260901', 0),
        (N'Revisar finanzas personales',  N'Mensual', 180, '20260701', 1);
END
GO

SELECT * FROM [dbo].[TBL_HABITO];
GO

-- CreateEnum
CREATE TYPE "ServiceType" AS ENUM ('WEATHER', 'HEATING', 'STORAGE', 'TIME', 'SENSOR');

-- CreateEnum
CREATE TYPE "Protocol" AS ENUM ('HTTP', 'MQTT', 'INTERNAL');

-- CreateEnum
CREATE TYPE "ServiceStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'ERROR');

-- CreateEnum
CREATE TYPE "TriggerType" AS ENUM ('SCHEDULED', 'EVENT', 'CONDITION');

-- CreateEnum
CREATE TYPE "ActionType" AS ENUM ('COMMAND', 'QUERY', 'WRITE');

-- CreateEnum
CREATE TYPE "ExecutionStatus" AS ENUM ('SUCCESS', 'FAILED', 'PENDING');

-- CreateEnum
CREATE TYPE "LogicalOperator" AS ENUM ('AND', 'OR');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "services" (
    "id" TEXT NOT NULL,
    "service_name" VARCHAR(100) NOT NULL,
    "service_type" "ServiceType" NOT NULL,
    "protocol" "Protocol" NOT NULL,
    "connection_config" JSONB NOT NULL DEFAULT '{}',
    "status" "ServiceStatus" NOT NULL DEFAULT 'ACTIVE',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "services_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "triggers" (
    "id" TEXT NOT NULL,
    "service_id" TEXT NOT NULL,
    "trigger_name" VARCHAR(100) NOT NULL,
    "trigger_type" "TriggerType" NOT NULL,
    "description" TEXT,
    "parameter_schema" JSONB NOT NULL DEFAULT '{}',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "triggers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "actions" (
    "id" TEXT NOT NULL,
    "service_id" TEXT NOT NULL,
    "action_name" VARCHAR(100) NOT NULL,
    "action_type" "ActionType" NOT NULL,
    "description" TEXT,
    "parameter_schema" JSONB NOT NULL DEFAULT '{}',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "actions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rules" (
    "id" TEXT NOT NULL,
    "user_id" TEXT,
    "rule_name" VARCHAR(150) NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rule_triggers" (
    "rule_id" TEXT NOT NULL,
    "trigger_id" TEXT NOT NULL,
    "logical_operator" "LogicalOperator" NOT NULL DEFAULT 'AND',
    "trigger_order" INTEGER NOT NULL DEFAULT 0,
    "trigger_config" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rule_triggers_pkey" PRIMARY KEY ("rule_id","trigger_id")
);

-- CreateTable
CREATE TABLE "rule_actions" (
    "rule_id" TEXT NOT NULL,
    "action_id" TEXT NOT NULL,
    "execution_order" INTEGER NOT NULL DEFAULT 0,
    "action_config" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rule_actions_pkey" PRIMARY KEY ("rule_id","action_id")
);

-- CreateTable
CREATE TABLE "rule_executions" (
    "id" TEXT NOT NULL,
    "rule_id" TEXT NOT NULL,
    "executed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "ExecutionStatus" NOT NULL,
    "trigger_data" JSONB,
    "action_results" JSONB,
    "error_message" TEXT,
    "execution_time_ms" INTEGER,

    CONSTRAINT "rule_executions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sensor_data" (
    "id" TEXT NOT NULL,
    "service_id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "data_type" VARCHAR(50) NOT NULL,
    "value" DOUBLE PRECISION NOT NULL,
    "unit" VARCHAR(20),
    "raw_payload" JSONB,

    CONSTRAINT "sensor_data_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "services_service_name_key" ON "services"("service_name");

-- CreateIndex
CREATE INDEX "services_service_type_idx" ON "services"("service_type");

-- CreateIndex
CREATE INDEX "services_status_idx" ON "services"("status");

-- CreateIndex
CREATE INDEX "services_is_active_idx" ON "services"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX "triggers_trigger_name_key" ON "triggers"("trigger_name");

-- CreateIndex
CREATE INDEX "triggers_service_id_idx" ON "triggers"("service_id");

-- CreateIndex
CREATE INDEX "triggers_trigger_type_idx" ON "triggers"("trigger_type");

-- CreateIndex
CREATE INDEX "triggers_is_active_idx" ON "triggers"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX "actions_action_name_key" ON "actions"("action_name");

-- CreateIndex
CREATE INDEX "actions_service_id_idx" ON "actions"("service_id");

-- CreateIndex
CREATE INDEX "actions_action_type_idx" ON "actions"("action_type");

-- CreateIndex
CREATE INDEX "actions_is_active_idx" ON "actions"("is_active");

-- CreateIndex
CREATE INDEX "rules_user_id_idx" ON "rules"("user_id");

-- CreateIndex
CREATE INDEX "rules_is_active_idx" ON "rules"("is_active");

-- CreateIndex
CREATE INDEX "rules_priority_idx" ON "rules"("priority");

-- CreateIndex
CREATE UNIQUE INDEX "rule_actions_rule_id_execution_order_key" ON "rule_actions"("rule_id", "execution_order");

-- CreateIndex
CREATE INDEX "rule_executions_rule_id_idx" ON "rule_executions"("rule_id");

-- CreateIndex
CREATE INDEX "rule_executions_status_idx" ON "rule_executions"("status");

-- CreateIndex
CREATE INDEX "rule_executions_executed_at_idx" ON "rule_executions"("executed_at");

-- CreateIndex
CREATE INDEX "sensor_data_service_id_idx" ON "sensor_data"("service_id");

-- CreateIndex
CREATE INDEX "sensor_data_data_type_idx" ON "sensor_data"("data_type");

-- CreateIndex
CREATE INDEX "sensor_data_timestamp_idx" ON "sensor_data"("timestamp");

-- AddForeignKey
ALTER TABLE "triggers" ADD CONSTRAINT "triggers_service_id_fkey" FOREIGN KEY ("service_id") REFERENCES "services"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "actions" ADD CONSTRAINT "actions_service_id_fkey" FOREIGN KEY ("service_id") REFERENCES "services"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rules" ADD CONSTRAINT "rules_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rule_triggers" ADD CONSTRAINT "rule_triggers_rule_id_fkey" FOREIGN KEY ("rule_id") REFERENCES "rules"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rule_triggers" ADD CONSTRAINT "rule_triggers_trigger_id_fkey" FOREIGN KEY ("trigger_id") REFERENCES "triggers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rule_actions" ADD CONSTRAINT "rule_actions_rule_id_fkey" FOREIGN KEY ("rule_id") REFERENCES "rules"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rule_actions" ADD CONSTRAINT "rule_actions_action_id_fkey" FOREIGN KEY ("action_id") REFERENCES "actions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rule_executions" ADD CONSTRAINT "rule_executions_rule_id_fkey" FOREIGN KEY ("rule_id") REFERENCES "rules"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sensor_data" ADD CONSTRAINT "sensor_data_service_id_fkey" FOREIGN KEY ("service_id") REFERENCES "services"("id") ON DELETE CASCADE ON UPDATE CASCADE;

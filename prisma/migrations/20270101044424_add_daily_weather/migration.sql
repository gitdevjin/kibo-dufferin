-- CreateTable
CREATE TABLE "DailyWeather" (
    "id" SERIAL NOT NULL,
    "date" DATE NOT NULL,
    "weatherCode" INTEGER,
    "temperatureMax" DOUBLE PRECISION,
    "temperatureMin" DOUBLE PRECISION,
    "temperatureMean" DOUBLE PRECISION,
    "precipitation" DOUBLE PRECISION,
    "snowfall" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DailyWeather_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DailyWeather_date_key" ON "DailyWeather"("date");

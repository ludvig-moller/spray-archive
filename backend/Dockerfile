FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY SprayArchive.Api/SprayArchive.Api.csproj SprayArchive.Api/
RUN dotnet restore SprayArchive.Api/SprayArchive.Api.csproj

COPY SprayArchive.Api/ SprayArchive.Api/
RUN dotnet publish SprayArchive.Api/SprayArchive.Api.csproj -c Release -o /app --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
LABEL org.opencontainers.image.source=https://github.com/ludvig-moller/spray-archive
WORKDIR /app
COPY --from=build /app .

RUN mkdir /uploads && chown $APP_UID /uploads

USER $APP_UID

EXPOSE 8080
ENTRYPOINT ["dotnet", "SprayArchive.Api.dll"]

from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_squared_error, mean_absolute_error, r2_score

X = [[1, 2], [2, 3], [3, 5]]   # [ساعات، تمارين]
Y = [8, 11, 180]                # النقط


model = LinearRegression()
model.fit(X, Y)
print(model.coef_)             # يعطي وزنين: [w1, w2]
print(model.predict([[3, 5]]))

y_pred = model.predict(X)
print("MSE =", mean_squared_error(Y, y_pred))
print("MAE =", mean_absolute_error(Y, y_pred))
print("R2  =", r2_score(Y, y_pred))